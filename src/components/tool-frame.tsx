import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

const InToolPage = createContext(false);

/** Wraps a Resources tool page's tool, so checkers drawn inside it skip their own box and heading. */
export function ToolFrameProvider({ children }: { children: ReactNode }) {
  return <InToolPage.Provider value>{children}</InToolPage.Provider>;
}

/** True when a checker is drawn on its own tool page (the page's panel is the box, its title the heading). */
export const useInToolPage = () => useContext(InToolPage);

/**
 * The outline and question line of a checker. In a guide it is a bordered box with the question on top;
 * on the checker's own tool page it is bare, so there is never a box inside a box or a repeated heading.
 */
export function CheckBox({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  const inTool = useInToolPage();
  if (inTool) return <View style={styles.bare}>{children}</View>;
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">{title}</ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  bare: { gap: Spacing.three },
});
