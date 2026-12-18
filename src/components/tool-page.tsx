import { usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { TOOL_GROUPS } from '@/lib/travel-tools';

import { ToolCards } from './article-ui';
import { CitySection } from './city-ui';
import { BackLink } from './hero-top';
import { LineIcon } from './line-icon';
import { heading, ThemedText } from './themed-text';
import { ToolFrameProvider } from './tool-frame';

/** Wide enough for the tool and a notes column side by side. */
const SIDE_WIDTH = 1000;

/** The tool's own entry in TOOL_GROUPS (icon, group) and three neighbours from its group for "More tools". */
function useToolEntry() {
  const path = usePathname();
  for (const g of TOOL_GROUPS) {
    const i = g.items.findIndex((t) => t.href === path);
    if (i < 0) continue;
    const others = [...g.items.slice(i + 1), ...g.items.slice(0, i)].filter((t) => !t.soon);
    return { tool: g.items[i], group: g.title, more: others.slice(0, 3) };
  }
  return null;
}

/**
 * Shared frame for a Resources tool: back link, an icon header (group, title, one-line intro), the tool on a white
 * panel, notes (tips and links) beside it on wide screens or under it, then three more tools from the same group.
 * `wide` gives the tool the full nav width (tables), with the notes under it. `after` (long reference tables) goes under
 * the tool in the same column, so the side column stays short; on narrow screens it comes after the notes.
 * Checkers inside skip their own box and question line (ToolFrameProvider), so there is never a box in a box.
 */
export function ToolPage({ title, intro, children, notes, after, wide }: { title: string; intro: string; children: ReactNode; notes?: ReactNode; after?: ReactNode; wide?: boolean }) {
  const theme = useTheme();
  const width = useWindowDimensions().width;
  const phone = width < 640;
  const side = !!notes && !wide && width >= SIDE_WIDTH;
  const entry = useToolEntry();
  const panel = (
    <View
      style={[
        styles.panel,
        { backgroundColor: theme.background, borderColor: theme.backgroundSelected },
        phone && styles.panelPhone,
      ]}>
      <ToolFrameProvider>{children}</ToolFrameProvider>
    </View>
  );
  return (
    <View style={{ gap: phone ? Spacing.three : Spacing.four }}>
      <BackLink parent={{ label: 'Tools', href: '/resources/tools' }} title={title} />
      <View style={styles.head}>
        {phone ? null : (
          <View style={[styles.icon, { backgroundColor: Accent + '1F' }]}>
            <LineIcon name={entry?.tool.icon ?? 'clip'} color={Accent} size={28} />
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          {entry ? (
            <ThemedText type="smallBold" style={styles.kicker}>
              {entry.group.toUpperCase()} TOOL
            </ThemedText>
          ) : null}
          <ThemedText {...heading(1)} style={[styles.title, phone && styles.titlePhone]}>{title}</ThemedText>
          <ThemedText themeColor="textSecondary" style={{ maxWidth: 760 }}>
            {intro}
          </ThemedText>
        </View>
      </View>
      {side ? (
        <View style={styles.sideRow}>
          <View style={{ flex: 1, minWidth: 0, gap: Spacing.five }}>
            {panel}
            {after ? <View style={{ gap: Spacing.three }}>{after}</View> : null}
          </View>
          <View style={styles.sideCol}>{notes}</View>
        </View>
      ) : (
        <>
          {panel}
          {notes ? <View style={{ gap: Spacing.three, maxWidth: wide ? undefined : 860 }}>{notes}</View> : null}
        </>
      )}
      {after && !side ? <View style={{ gap: Spacing.three, marginTop: Spacing.three }}>{after}</View> : null}
      {entry && entry.more.length ? (
        <View style={{ marginTop: Spacing.three }}>
          <CitySection title="More tools" more={{ href: '/resources/tools', label: 'View all' }}>
            <ToolCards items={entry.more} />
          </CitySection>
        </View>
      ) : null}
    </View>
  );
}

/** A big number with a small label under it. */
export function Stat({ big, label }: { big: string; label: string }) {
  return (
    <View style={{ gap: 2, minWidth: 130 }}>
      <ThemedText style={{ fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{big}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  icon: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  kicker: { color: Accent, fontSize: 12, letterSpacing: 0.8 },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800' },
  titlePhone: { fontSize: 26, lineHeight: 32 },
  panel: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    padding: Spacing.five,
    gap: Spacing.three,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  // Phones: no box around the tool, so boxes inside it (answers, tables) are never a box in a box.
  panelPhone: { padding: 0, borderWidth: 0, borderRadius: 0, shadowOpacity: 0, backgroundColor: 'transparent' },
  sideRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.five },
  sideCol: { width: 340, gap: Spacing.three },
});
