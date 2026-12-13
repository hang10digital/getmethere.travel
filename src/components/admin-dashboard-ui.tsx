import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Danger } from './admin-ui';
import { ThemedText } from './themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DashboardBucket } from '@/lib/admin';

/** 1,284 / 12.9K / 4.2M */
export function compact(n: number): string {
  if (Math.abs(n) < 10_000) return n.toLocaleString();
  if (Math.abs(n) < 1_000_000) return `${(n / 1000).toFixed(n < 100_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

/** Change from the previous period: "▲ 12%", "▼ 3", "new", or nothing to compare. */
export function change(cur: number, prev: number): { arrow: '▲' | '▼' | ''; text: string } {
  if (cur === prev) return { arrow: '', text: 'no change' };
  if (prev === 0) return { arrow: '▲', text: `+${cur.toLocaleString()}` };
  const pct = Math.round(((cur - prev) / prev) * 100);
  return { arrow: cur > prev ? '▲' : '▼', text: pct === 0 ? `${cur > prev ? '+' : ''}${(cur - prev).toLocaleString()}` : `${Math.abs(pct)}%` };
}

/**
 * A headline number: label, value, and its change against the previous period. Only the arrow is
 * coloured (teal when the move is good, red when it's bad); the figure stays in text colour.
 */
export function KpiTile({
  label,
  value,
  prev,
  compare,
  downIsGood,
  note,
  big,
}: {
  label: string;
  value: number | string;
  prev?: number;
  compare?: string;
  downIsGood?: boolean;
  note?: string;
  big?: boolean;
}) {
  const theme = useTheme();
  const d = typeof value === 'number' && prev !== undefined ? change(value, prev) : null;
  const good = d && d.arrow ? (d.arrow === '▲') !== !!downIsGood : null;
  return (
    <View style={[styles.tile, big && styles.tileBig, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText style={big ? styles.hero : styles.value}>{typeof value === 'number' ? compact(value) : value}</ThemedText>
      {d ? (
        <ThemedText type="small" themeColor="textSecondary" accessibilityLabel={`${d.arrow === '▲' ? 'up' : d.arrow === '▼' ? 'down' : ''} ${d.text} ${compare ?? ''}`}>
          {d.arrow ? <ThemedText type="smallBold" style={{ color: good ? Accent : Danger }}>{`${d.arrow} `}</ThemedText> : null}
          <ThemedText type="smallBold">{d.text}</ThemedText>
          {compare ? ` ${compare}` : ''}
        </ThemedText>
      ) : null}
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function TileRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

/** A section heading with an optional quiet line under it. */
export function SectionHead({ title, note }: { title: string; note?: string }) {
  return (
    <View style={{ gap: 2, marginTop: Spacing.two }}>
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        {title}
      </ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** How a bucket's start reads on the axis and in the tooltip. */
export function bucketLabel(at: string, bucket: DashboardBucket, long = false): string {
  const d = new Date(at);
  if (bucket === 'hour') return d.toLocaleTimeString(undefined, { hour: 'numeric' });
  if (bucket === 'month') return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  const day = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return bucket === 'week' && long ? `Week of ${day}` : day;
}

/**
 * Bars over time for one measure (one hue, no legend). The header gives the period's figure; hover or
 * tap a bar to read that hour/day/week instead. A faint top line marks the tallest bar's value.
 */
export function PeriodBars({
  title,
  summary,
  data,
  bucket,
  empty,
}: {
  title: string;
  summary: string;
  data: { at: string; value: number }[];
  bucket: DashboardBucket;
  empty?: string;
}) {
  const theme = useTheme();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const shown = active === null ? null : data[active];
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.head}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="small" themeColor={shown ? 'text' : 'textSecondary'} style={shown ? { fontWeight: '600' } : undefined}>
          {shown ? `${bucketLabel(shown.at, bucket, true)}: ${shown.value.toLocaleString()}` : summary}
        </ThemedText>
      </View>
      <View style={styles.plot}>
        {max > 0 ? (
          <>
            <View style={[styles.grid, { borderColor: theme.backgroundSelected }]} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.maxLabel}>
              {compact(max)}
            </ThemedText>
          </>
        ) : (
          <ThemedText type="small" themeColor="textSecondary" style={styles.emptyNote}>
            {empty ?? 'Nothing yet in this range'}
          </ThemedText>
        )}
        <View style={[styles.bars, { borderColor: theme.backgroundSelected }]} accessibilityLabel={`${title}: ${summary}`}>
          {data.map((d, i) => (
            <Pressable
              key={d.at}
              style={styles.barHit}
              onHoverIn={() => setActive(i)}
              onHoverOut={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onPress={() => setActive(active === i ? null : i)}
              accessibilityLabel={`${bucketLabel(d.at, bucket, true)}: ${d.value}`}>
              <View
                style={[
                  styles.bar,
                  {
                    height: d.value && max ? `${Math.max(3, (d.value / max) * 100)}%` : 0,
                    backgroundColor: Accent,
                    opacity: active === null || active === i ? 1 : 0.4,
                  },
                ]}
              />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.head}>
        <ThemedText type="small" themeColor="textSecondary">
          {data.length ? bucketLabel(data[0].at, bucket) : ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {data.length > 1 ? bucketLabel(data[data.length - 1].at, bucket) : ''}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  tile: { flexGrow: 1, flexBasis: 140, borderWidth: 1, borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.half },
  tileBig: { flexBasis: 150 },
  value: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  hero: { fontSize: 48, lineHeight: 56, fontWeight: '600' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: Spacing.two, flexWrap: 'wrap' },
  plot: { height: 150, justifyContent: 'flex-end' },
  grid: { position: 'absolute', left: 0, right: 0, top: 20, borderTopWidth: StyleSheet.hairlineWidth },
  maxLabel: { position: 'absolute', left: 0, top: 2, fontSize: 11 },
  emptyNote: { position: 'absolute', left: 0, right: 0, top: 60, textAlign: 'center' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 130, borderBottomWidth: 1, gap: 2 },
  barHit: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '100%', maxWidth: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
