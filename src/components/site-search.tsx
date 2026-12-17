import { lazy, Suspense, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

import { LineIcon } from './line-icon';

// The search panel and everything it searches (how-tos, rewards, airlines, hotel brands...) load the first
// time the 🔍 is tapped, not with every page (Mark, 2026-12-17: 3-4 s loads on phones).
const SiteSearch = lazy(() => import('./site-search-panel').then((m) => ({ default: m.SiteSearch })));

/** The 🔍 in the site header. Opens the search; ⌘K / Ctrl+K does too, on the web. */
export function SiteSearchButton() {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Search the site"
        {...({ title: 'Search (⌘K)' } as object)}
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={styles.button}>
        <LineIcon name="search" color={theme.text} size={20} />
      </Pressable>
      {open ? (
        <Suspense fallback={null}>
          <SiteSearch onClose={() => setOpen(false)} />
        </Suspense>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  button: { padding: 2 },
});
