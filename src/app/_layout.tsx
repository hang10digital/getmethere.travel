import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';

import { ErrorScreen, isChunkLoadError, PageErrorBoundary, reloadForNewVersion } from '@/components/error-boundary';
import { SiteHeader } from '@/components/site-header';
import { ThemedView } from '@/components/themed-view';
import { TripSaveHost } from '@/components/trip-save';
import { startSession } from '@/lib/api';
import { useScheme } from '@/lib/color-scheme';
import { usePrefsVersion } from '@/lib/prefs';
import { recordPath } from '@/lib/nav-trail';
import { loadSiteContent, useContentVersion } from '@/lib/site-content';

export default function RootLayout() {
  const scheme = useScheme();
  const pathname = usePathname();
  useEffect(() => recordPath(pathname), [pathname]);
  useEffect(() => startSession(), []);
  useEffect(() => void loadSiteContent().catch(() => undefined), []);
  // Admin-edited content (lounges etc.) lives outside React state, so pages are remounted when it changes.
  const contentVersion = useContentVersion();
  // Likewise for display preferences (12h/24h, miles/km, ...), which are read by plain formatting functions.
  const prefsVersion = usePrefsVersion();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        {/* resetKey: a crash on one page clears when you go to another page. */}
        <PageErrorBoundary resetKey={pathname}>
          <Stack key={`${contentVersion}-${prefsVersion}`} screenOptions={{ headerShown: false }} />
        </PageErrorBoundary>
        {/* "Saved · Add to a trip" after a Save bookmark, and the trip picker. */}
        <TripSaveHost />
      </ThemedView>
    </ThemeProvider>
  );
}

/** Last resort if the layout itself (header, theme) crashes: a friendly screen instead of a white page. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    if (isChunkLoadError(error)) reloadForNewVersion();
  }, [error]);
  return (
    <ThemedView style={{ flex: 1 }}>
      <ErrorScreen error={error} onRetry={() => void retry()} />
    </ThemedView>
  );
}
