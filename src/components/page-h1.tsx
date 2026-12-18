import { usePathname } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { onPageTitles, pageTitleFor } from '@/lib/page-meta';

import { heading, ThemedText } from './themed-text';

/**
 * The page's one h1 for pages whose design has no title on screen (the section home pages and tabs:
 * Flights, Hotels, Explore, Rewards, Resources…, where the tab row says where you are). It reads the
 * page's own title (usePageMeta), so search engines and screen readers get the same words as the browser
 * tab, and it is visually hidden (the usual "screen reader only" style), so the design doesn't change.
 * Pages with a visible title make that the h1 instead (heading(1)).
 */
export function PageH1({ text }: { text?: string }) {
  const pathname = usePathname();
  const fromMeta = useSyncExternalStore(onPageTitles, () => pageTitleFor(pathname), () => undefined);
  const title = text ?? fromMeta;
  if (!title || Platform.OS !== 'web') return null;
  return (
    <ThemedText {...heading(1)} style={styles.hidden}>
      {title}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', borderWidth: 0, ...({ clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' } as object) },
});
