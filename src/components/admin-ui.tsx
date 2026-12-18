import { Link, usePathname } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useOpenTicketCount } from '@/lib/support';

import { ThemedText } from './themed-text';

export const Danger = '#D93F3F';

type AdminTab = { href: string; label: string };
type AdminSection = { label: string; tabs: AdminTab[] };

/** Admin pages grouped into a few sections: the top row picks a section, the row under it picks a page. */
const SECTIONS: AdminSection[] = [
  {
    label: 'Business',
    tabs: [
      { href: '/admin', label: 'Overview' },
      { href: '/admin/engagement', label: 'Engagement' },
      { href: '/admin/payments', label: 'Payments' },
    ],
  },
  {
    label: 'People',
    tabs: [
      { href: '/admin/users', label: 'Users' },
      { href: '/admin/businesses', label: 'Businesses' },
      { href: '/admin/safety', label: 'Safety' },
    ],
  },
  {
    label: 'Content',
    tabs: [
      { href: '/admin/content', label: 'Content' },
      { href: '/admin/data', label: 'Data health' },
      { href: '/admin/trips', label: 'Trips' },
    ],
  },
  {
    label: 'Inbox',
    tabs: [
      { href: '/admin/support', label: 'Support' },
      { href: '/admin/messages', label: 'Messages' },
      { href: '/admin/emails', label: 'Emails' },
    ],
  },
  {
    label: 'Setup',
    tabs: [
      { href: '/admin/status', label: 'Status' },
      { href: '/admin/reliability', label: 'Reliability' },
      { href: '/admin/tracking', label: 'Tracking' },
      { href: '/admin/ai', label: 'AI' },
      { href: '/admin/activity', label: 'Activity' },
    ],
  },
];

function tabActive(href: string, pathname: string) {
  return href === '/admin' ? pathname === '/admin' || pathname === '/admin/' : pathname === href || pathname.startsWith(`${href}/`);
}

/** Page title plus the section row and the page row for the section you are in. */
export function AdminNav({ title, intro }: { title: string; intro?: string }) {
  const pathname = usePathname();
  const theme = useTheme();
  const waiting = useOpenTicketCount(true);
  const current = SECTIONS.find((s) => s.tabs.some((t) => tabActive(t.href, pathname))) ?? SECTIONS[0];
  const badge = (n: number | null | undefined) =>
    n ? <ThemedText type="smallBold" style={{ color: Accent }}>{` ${n}`}</ThemedText> : null;
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
        ADMIN
      </ThemedText>
      <View style={styles.tabs} accessibilityRole="tablist">
        {SECTIONS.map((s) => {
          const active = s === current;
          return (
            <Link key={s.label} href={s.tabs[0].href as never} asChild>
              <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }}>
                <ThemedText type="smallBold" themeColor={active ? 'text' : 'textSecondary'} style={active ? styles.activeTab : undefined}>
                  {s.label}
                  {s.label === 'Inbox' ? badge(waiting) : null}
                </ThemedText>
              </Pressable>
            </Link>
          );
        })}
      </View>
      <View style={[styles.subTabs, { borderColor: theme.backgroundSelected }]} accessibilityRole="tablist">
        {current.tabs.map((t) => {
          const active = tabActive(t.href, pathname);
          return (
            <Link key={t.href} href={t.href as never} asChild>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={StyleSheet.flatten([styles.subTab, active ? { backgroundColor: theme.backgroundSelected } : null])}>
                <ThemedText type="small" themeColor={active ? 'text' : 'textSecondary'} style={active ? styles.subTabActive : undefined}>
                  {t.label}
                  {t.href === '/admin/support' ? badge(waiting) : null}
                </ThemedText>
              </Pressable>
            </Link>
          );
        })}
      </View>
      <ThemedText type="subtitle">{title}</ThemedText>
      {intro ? <ThemedText themeColor="textSecondary">{intro}</ThemedText> : null}
    </View>
  );
}

/** A headline number with a label and an optional quiet note underneath. */
export function Stat({ label, value, note }: { label: string; value: number | string; note?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText style={styles.statValue}>{typeof value === 'number' ? value.toLocaleString() : value}</ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <View style={styles.statGrid}>{children}</View>;
}

/** A quiet text action. `confirm` asks for a second tap before running (no browser dialogs). */
export function Action({
  label,
  onPress,
  tone,
  confirm,
  disabled,
}: {
  label: string;
  onPress: () => void | Promise<void>;
  tone?: 'accent' | 'danger';
  confirm?: string;
  disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  const color = tone === 'danger' || armed ? Danger : tone === 'accent' ? Accent : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      disabled={disabled || busy}
      onPress={async () => {
        if (confirm && !armed) return setArmed(true);
        setArmed(false);
        setBusy(true);
        try {
          await onPress();
        } finally {
          setBusy(false);
        }
      }}
      style={{ opacity: disabled || busy ? 0.5 : 1 }}>
      <ThemedText type="smallBold" themeColor={color ? undefined : 'textSecondary'} style={color ? { color } : undefined}>
        {armed ? confirm : label}
      </ThemedText>
    </Pressable>
  );
}

/** A small rounded tag, e.g. "Admin", "Suspended", "Featured". */
export function Tag({ label, tone }: { label: string; tone?: 'accent' | 'danger' }) {
  const theme = useTheme();
  const color = tone === 'danger' ? Danger : tone === 'accent' ? Accent : theme.textSecondary;
  return (
    <View style={[styles.tag, { borderColor: color }]}>
      <ThemedText style={[styles.tagText, { color }]}>{label}</ThemedText>
    </View>
  );
}

/** A divider-separated list row. */
export function ListRow({ children, last }: { children: ReactNode; last?: boolean }) {
  const theme = useTheme();
  return <View style={[styles.listRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }]}>{children}</View>;
}

/**
 * Daily bars for one series (one hue, no legend). Hover or tap a bar to read its day and value.
 */
export function DailyBars({ data, label }: { data: { day: string; value: number }[]; label: string }) {
  const theme = useTheme();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((n, d) => n + d.value, 0);
  const shown = active === null ? null : data[active];
  const fmt = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.chartHead}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {shown ? `${fmt(shown.day)}: ${shown.value.toLocaleString()}` : `${total.toLocaleString()} in the last ${data.length} days`}
        </ThemedText>
      </View>
      <View style={[styles.bars, { borderColor: theme.backgroundSelected }]} accessibilityLabel={`${label}: ${total} in the last ${data.length} days`}>
        {data.map((d, i) => (
          <Pressable
            key={d.day}
            style={styles.barHit}
            onHoverIn={() => setActive(i)}
            onHoverOut={() => setActive(null)}
            onPress={() => setActive(active === i ? null : i)}
            accessibilityLabel={`${fmt(d.day)}: ${d.value}`}>
            <View
              style={[
                styles.bar,
                {
                  height: d.value ? `${Math.max(4, (d.value / max) * 100)}%` : 0,
                  backgroundColor: Accent,
                  opacity: active === null || active === i ? 1 : 0.45,
                },
              ]}
            />
          </Pressable>
        ))}
      </View>
      <View style={styles.chartHead}>
        <ThemedText type="small" themeColor="textSecondary">
          {data.length ? fmt(data[0].day) : ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Today
        </ThemedText>
      </View>
    </View>
  );
}

/** Horizontal bars for a few categories of one measure (e.g. users per plan). */
export function BarList({ rows }: { rows: { label: string; value: number; note?: string }[] }) {
  const theme = useTheme();
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={{ gap: Spacing.two }}>
      {rows.map((r) => (
        <View key={r.label} style={{ gap: Spacing.one }}>
          <View style={styles.chartHead}>
            <ThemedText type="small">
              {r.label}
              {r.note ? <ThemedText type="small" themeColor="textSecondary">{`  ${r.note}`}</ThemedText> : null}
            </ThemedText>
            <ThemedText type="smallBold">{r.value.toLocaleString()}</ThemedText>
          </View>
          <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
            <View style={[styles.fillBar, { width: `${(r.value / max) * 100}%`, backgroundColor: Accent }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  kicker: { letterSpacing: 1.2, fontSize: 12 },
  tabs: { flexDirection: 'row', columnGap: Spacing.four, rowGap: Spacing.two, flexWrap: 'wrap' },
  activeTab: { textDecorationLine: 'underline', textDecorationColor: Accent },
  subTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one, paddingBottom: Spacing.two, borderBottomWidth: 1 },
  subTab: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.one, borderRadius: 999 },
  subTabActive: { fontWeight: 600 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  stat: { flexGrow: 1, flexBasis: 150, borderWidth: 1, borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.half },
  statValue: { fontSize: 28, lineHeight: 34, fontWeight: 600 },
  tag: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 1 },
  tagText: { fontSize: 11, lineHeight: 16, fontWeight: 600 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: 140, borderBottomWidth: 1, gap: 2 },
  barHit: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fillBar: { height: '100%', borderRadius: 4 },
});
