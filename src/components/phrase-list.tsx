import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { InfoTable } from './article-ui';
import { ThemedText } from './themed-text';

export type PhraseRow = { en: string; say: string; script?: string; sounds: string; note?: string };

/** Words are never cut in the middle ("Buongiorn-o"): lines only break between words. */
const wholeWords = { wordBreak: 'normal', overflowWrap: 'normal', hyphens: 'none' } as object;

/**
 * Phrases to say abroad. A three-column table (English, the language, Sounds like) on wide screens; on
 * phones each phrase is its own stacked block (Mark, 2026-12-17): the English as a small label, the
 * phrase big and bold, then how it sounds in muted text, so no column is squeezed.
 */
export function PhraseList({ head, rows, flex }: { head: [string, string, string]; rows: PhraseRow[]; flex?: number[] }) {
  const narrow = useWindowDimensions().width < 600;
  const theme = useTheme();
  if (!narrow) {
    return (
      <InfoTable
        head={head}
        flex={flex}
        rows={rows.map((r) => [
          r.en,
          `**${r.say}**${r.script && r.script !== r.say ? ` · ${r.script}` : ''}`,
          r.note ? `${r.sounds} · ${r.note}` : r.sounds,
        ])}
      />
    );
  }
  return (
    <View>
      {rows.map((r, i) => (
        <View key={`${i}-${r.en}`} style={[styles.row, { borderTopColor: theme.backgroundSelected }, i === 0 && { borderTopWidth: 0 }]}>
          <ThemedText type="small" themeColor="textSecondary" style={[styles.label, wholeWords]}>
            {r.en}
          </ThemedText>
          <ThemedText style={[styles.say, wholeWords]}>
            {r.say}
            {r.script && r.script !== r.say ? <ThemedText themeColor="textSecondary">{`  ${r.script}`}</ThemedText> : null}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={wholeWords}>
            {r.note ? `${r.sounds} · ${r.note}` : r.sounds}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 2, paddingVertical: Spacing.two + 2, borderTopWidth: StyleSheet.hairlineWidth },
  label: { fontSize: 12, lineHeight: 16, textTransform: 'uppercase', letterSpacing: 0.4 },
  say: { fontSize: 20, lineHeight: 26, fontWeight: '800' },
});
