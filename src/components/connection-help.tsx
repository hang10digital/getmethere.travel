import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { connectionHelp } from '@/lib/terminal-transfers';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';

const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/**
 * "Changing terminals at ORD": what the airport's own website says about getting from the arrival terminal to the
 * departure terminal (terminal-transfers.ts), with the source link and the date we read it. Terminal to terminal
 * only, never gate to gate. Shows nothing where we have no verified facts for the airport.
 *
 * Opens by itself when flight data gives two different terminals we know; otherwise it's a one-line tap target.
 */
export function ConnectionHelp({ code, inTerminal, outTerminal, fromAbroad = false }: { code: string; inTerminal?: string; outTerminal?: string; fromAbroad?: boolean }) {
  const theme = useTheme();
  const help = connectionHelp(code, inTerminal, outTerminal, fromAbroad);
  const change = !!help?.from && !!help?.to && help.from !== help.to;
  const [open, setOpen] = useState(change || fromAbroad);
  if (!help) return null;
  const route = help.from && help.to ? (help.from === help.to ? `both flights use ${help.from}` : `${help.from} → ${help.to}`) : '';
  return (
    <View style={styles.box}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Changing planes at ${code}: ${open ? 'hide' : 'show'} how to connect`}
        style={styles.head}
        hitSlop={6}>
        <LineIcon name="route" color={Accent} size={14} />
        <ThemedText type="small" style={{ flex: 1, color: Accent, fontWeight: '600' }}>
          {fromAbroad ? `Connecting at ${code} after customs` : `Changing planes at ${code}`}
          {route ? <ThemedText type="small" themeColor="textSecondary">{` · ${route}`}</ThemedText> : null}
        </ThemedText>
        <LineIcon name={open ? 'up' : 'down'} color={theme.textSecondary} size={14} />
      </Pressable>
      {open ? (
        <View style={styles.body}>
          {help.airside ? (
            <ThemedText type="small" style={styles.tag}>
              ✓ Stays inside security
            </ThemedText>
          ) : null}
          {help.lines.map((l) => (
            <ThemedText key={l} type="small">
              {l}
            </ThemedText>
          ))}
          <ThemedText type="small" themeColor="textSecondary" style={styles.source}>
            From{' '}
            {help.sources.map((s, n) => (
              <ThemedText key={s.url} type="small" style={styles.source}>
                {n ? ' and ' : ''}
                <ThemedText type="small" style={[styles.source, { color: Accent }]} onPress={() => Linking.openURL(s.url)}>
                  {s.name}
                </ThemedText>
              </ThemedText>
            ))}
            , checked {shortDate(help.checked)}. Terminals and gates change: check your boarding pass and the airport signs on the day.
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: Spacing.one },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  body: { gap: 4, marginTop: 4, paddingLeft: 20 },
  tag: { color: '#0F766E', fontWeight: '600' },
  source: { fontSize: 12, lineHeight: 16 },
});
