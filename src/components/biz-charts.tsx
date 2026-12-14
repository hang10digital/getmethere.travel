import { createElement, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

/**
 * Calm charts for the business owner pages: neutral marks, one accent for the line or the latest point,
 * recessive grid, hover read-outs. The line charts are SVG on the web (where owners manage their pages);
 * elsewhere they fall back to simple bars.
 */

const onWeb = Platform.OS === 'web';
const fmtDay = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const fmtN = (n: number) => n.toLocaleString();

/** A raw SVG element on the web (react-native-web renders to the DOM). */
const svg = (tag: string, props: Record<string, unknown>, ...children: ReactNode[]) => createElement(tag, props, ...children);

/** Change vs the previous period, as "↑ 12%". Null when there's nothing fair to compare. */
export function change(now: number, before: number | undefined, complete: boolean | undefined) {
  if (before === undefined || !complete) return null;
  if (before === 0) return now > 0 ? { text: 'New', up: true } : null;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return { text: 'No change', up: null };
  return { text: `${pct > 0 ? '↑' : '↓'} ${Math.abs(pct)}%`, up: pct > 0 };
}

/** A KPI tile: label, big number, change vs before, and a sparkline. */
export function KpiTile({
  label,
  value,
  delta,
  periodLabel,
  spark,
  note,
}: {
  label: string;
  value: number;
  delta?: ReturnType<typeof change>;
  periodLabel: string;
  spark?: number[];
  note?: string;
}) {
  const theme = useTheme();
  const tone = delta?.up === true ? '#16794C' : delta?.up === false ? '#B4232A' : theme.textSecondary;
  return (
    <View style={[styles.tile, { backgroundColor: theme.background, borderColor: theme.backgroundSelected }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.tileRow}>
        <ThemedText style={styles.big}>{fmtN(value)}</ThemedText>
        {spark && spark.length > 1 ? <Sparkline values={spark} /> : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {delta ? (
          <>
            <ThemedText type="smallBold" style={{ color: tone }}>
              {delta.text}
            </ThemedText>{' '}
            vs {periodLabel}
          </>
        ) : (
          (note ?? ' ')
        )}
      </ThemedText>
    </View>
  );
}

/** A tiny trend line: grey, with the last point in the accent. */
export function Sparkline({ values, width = 96, height = 32 }: { values: number[]; width?: number; height?: number }) {
  const theme = useTheme();
  const max = Math.max(1, ...values);
  const step = width / Math.max(1, values.length - 1);
  const y = (v: number) => height - 3 - (v / max) * (height - 6);
  if (!onWeb) {
    return (
      <View style={{ width, height, flexDirection: 'row', alignItems: 'flex-end', gap: 1 }}>
        {values.map((v, i) => (
          <View key={i} style={{ flex: 1, height: `${Math.max(6, (v / max) * 100)}%`, backgroundColor: i === values.length - 1 ? Accent : theme.backgroundSelected }} />
        ))}
      </View>
    );
  }
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = values.length - 1;
  return svg(
    'svg',
    { width, height, viewBox: `0 0 ${width} ${height}`, 'aria-hidden': true, style: { overflow: 'visible' } },
    svg('polyline', { points: pts, fill: 'none', stroke: theme.textSecondary, strokeOpacity: 0.55, strokeWidth: 1.5, strokeLinejoin: 'round', strokeLinecap: 'round' }),
    svg('circle', { cx: last * step, cy: y(values[last]), r: 3, fill: Accent }),
  );
}

/** Nice round top for an axis. */
function niceMax(v: number) {
  if (v <= 5) return 5;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = v / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}

/**
 * One measure over time: a 2px accent line over a faint area, three quiet gridlines, the first and last day
 * on the axis, and a crosshair with the day's number on hover. The previous period, when given, is a
 * dashed grey line behind it.
 */
export function LineChart({ data, previous, label, height = 200 }: { data: { day: string; value: number }[]; previous?: number[]; label: string; height?: number }) {
  const theme = useTheme();
  const [w, setW] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const total = data.reduce((n, d) => n + d.value, 0);
  const shown = active === null ? null : data[active];
  const head = (
    <View style={styles.chartHead}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {shown ? `${fmtDay(shown.day)}: ${fmtN(shown.value)}` : `${fmtN(total)} in ${data.length} days`}
      </ThemedText>
    </View>
  );
  if (!onWeb || data.length < 2) {
    return (
      <View style={{ gap: Spacing.two }}>
        {head}
        <Bars data={data} height={height} active={active} setActive={setActive} />
      </View>
    );
  }
  const padL = 36;
  const padB = 22;
  const plotW = Math.max(0, w - padL);
  const plotH = height - padB;
  const top = niceMax(Math.max(1, ...data.map((d) => d.value), ...(previous ?? [])));
  const x = (i: number) => padL + (i / (data.length - 1)) * plotW;
  const y = (v: number) => plotH - (v / top) * (plotH - 6);
  const line = data.map((d, i) => `${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const area = `${padL},${plotH} ${line} ${x(data.length - 1).toFixed(1)},${plotH}`;
  const prevLine = previous && previous.length === data.length ? previous.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ') : null;
  const grid = [0, 0.5, 1].map((f) => f * top);
  const onMove = (e: { clientX: number; currentTarget: { getBoundingClientRect: () => { left: number } } }) => {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - padL;
    const i = Math.round((px / plotW) * (data.length - 1));
    setActive(Math.min(data.length - 1, Math.max(0, i)));
  };
  return (
    <View style={{ gap: Spacing.two }}>
      {head}
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} accessibilityLabel={`${label}: ${total} in ${data.length} days`}>
        {w > 0
          ? svg(
              'svg',
              { width: w, height, onMouseMove: onMove, onMouseLeave: () => setActive(null), style: { display: 'block', cursor: 'crosshair', fontFamily: 'inherit' } },
              ...grid.map((g) =>
                svg(
                  'g',
                  { key: `g${g}` },
                  svg('line', { x1: padL, x2: w, y1: y(g), y2: y(g), stroke: theme.backgroundSelected, strokeWidth: 1 }),
                  svg('text', { x: padL - 8, y: y(g) + 4, textAnchor: 'end', fontSize: 11, fill: theme.textSecondary }, fmtN(Math.round(g))),
                ),
              ),
              prevLine ? svg('polyline', { key: 'prev', points: prevLine, fill: 'none', stroke: theme.textSecondary, strokeOpacity: 0.45, strokeWidth: 1.5, strokeDasharray: '4 4' }) : null,
              svg('polygon', { key: 'area', points: area, fill: Accent, fillOpacity: 0.08 }),
              svg('polyline', { key: 'line', points: line, fill: 'none', stroke: Accent, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' }),
              active !== null
                ? svg(
                    'g',
                    { key: 'hover' },
                    svg('line', { x1: x(active), x2: x(active), y1: 0, y2: plotH, stroke: theme.textSecondary, strokeOpacity: 0.4 }),
                    svg('circle', { cx: x(active), cy: y(data[active].value), r: 4.5, fill: Accent, stroke: theme.background, strokeWidth: 2 }),
                  )
                : null,
              svg('text', { key: 'x0', x: padL, y: height - 4, fontSize: 11, fill: theme.textSecondary }, fmtDay(data[0].day)),
              svg('text', { key: 'x1', x: w, y: height - 4, fontSize: 11, textAnchor: 'end', fill: theme.textSecondary }, 'Today'),
            )
          : null}
      </View>
      {prevLine ? (
        <View style={styles.legend}>
          <View style={[styles.key, { backgroundColor: Accent }]} />
          <ThemedText type="small" themeColor="textSecondary">
            This period
          </ThemedText>
          <View style={[styles.key, styles.keyDashed, { borderColor: theme.textSecondary }]} />
          <ThemedText type="small" themeColor="textSecondary">
            Period before
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

/** Daily bars in grey, the hovered (or latest) one in the accent. Used for small counts and off the web. */
export function Bars({
  data,
  height = 120,
  active,
  setActive,
}: {
  data: { day: string; value: number }[];
  height?: number;
  active: number | null;
  setActive: (i: number | null) => void;
}) {
  const theme = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const lit = active ?? data.length - 1;
  return (
    <View style={[styles.bars, { height, borderColor: theme.backgroundSelected }]}>
      {data.map((d, i) => (
        <Pressable
          key={d.day}
          style={styles.barHit}
          onHoverIn={() => setActive(i)}
          onHoverOut={() => setActive(null)}
          onPress={() => setActive(active === i ? null : i)}
          accessibilityLabel={`${fmtDay(d.day)}: ${d.value}`}>
          <View style={[styles.bar, { height: d.value ? `${Math.max(3, (d.value / max) * 100)}%` : 0, backgroundColor: i === lit ? Accent : theme.backgroundSelected }]} />
        </Pressable>
      ))}
    </View>
  );
}

/** A small daily chart with its own header (saves, trip adds). */
export function SmallBars({ data, label }: { data: { day: string; value: number }[]; label: string }) {
  const [active, setActive] = useState<number | null>(null);
  const total = data.reduce((n, d) => n + d.value, 0);
  const shown = active === null ? null : data[active];
  return (
    <View style={{ gap: Spacing.two, flex: 1, minWidth: 260 }}>
      <View style={styles.chartHead}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {shown ? `${fmtDay(shown.day)}: ${fmtN(shown.value)}` : `${fmtN(total)} in ${data.length} days`}
        </ThemedText>
      </View>
      <Bars data={data} height={90} active={active} setActive={setActive} />
    </View>
  );
}

/**
 * From looking to acting: each step's bar is its share of page views, with that share as a number.
 * Grey bars; the first step (the base) in the accent.
 */
export function Funnel({ steps }: { steps: { label: string; value: number; hint?: string }[] }) {
  const theme = useTheme();
  const base = Math.max(1, steps[0]?.value ?? 1);
  return (
    <View style={{ gap: Spacing.three }}>
      {steps.map((s, i) => {
        const rate = i > 0 ? (s.value / base) * 100 : null;
        return (
          <View key={s.label} style={{ gap: 6 }}>
            <View style={styles.chartHead}>
              <ThemedText type="small">
                <ThemedText type="smallBold">{s.label}</ThemedText>
                {s.hint ? <ThemedText type="small" themeColor="textSecondary">{`  ${s.hint}`}</ThemedText> : null}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                <ThemedText type="smallBold">{fmtN(s.value)}</ThemedText>
                {rate !== null ? `  ·  ${rate < 10 ? rate.toFixed(1) : Math.round(rate)}% of views` : ''}
              </ThemedText>
            </View>
            <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
              <View style={[styles.fill, { width: `${Math.max(1.5, (s.value / base) * 100)}%`, backgroundColor: i === 0 ? Accent : theme.textSecondary, opacity: i === 0 ? 1 : 0.45 }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** A labelled breakdown in grey bars (which links people tapped). */
export function Breakdown({ rows }: { rows: { label: string; value: number }[] }) {
  const theme = useTheme();
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={{ gap: Spacing.two }}>
      {rows.map((r) => (
        <View key={r.label} style={{ gap: 4 }}>
          <View style={styles.chartHead}>
            <ThemedText type="small">{r.label}</ThemedText>
            <ThemedText type="smallBold">{fmtN(r.value)}</ThemedText>
          </View>
          <View style={[styles.track, { height: 8, backgroundColor: theme.backgroundElement }]}>
            <View style={[styles.fill, { width: `${(r.value / max) * 100}%`, backgroundColor: theme.textSecondary, opacity: 0.55 }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flexGrow: 1, flexBasis: 200, borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: 4 },
  tileRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.two },
  big: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.5 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two, flexWrap: 'wrap' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  key: { width: 16, height: 2, borderRadius: 1, marginLeft: Spacing.one },
  keyDashed: { height: 0, borderTopWidth: 2, borderStyle: 'dashed', backgroundColor: 'transparent' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderBottomWidth: 1 },
  barHit: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  track: { height: 12, borderRadius: 6, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6 },
});
