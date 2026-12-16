import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';

import { AskBubbleHost } from '@/components/ask-bubble';
import { JoinSheetHost } from '@/components/join-sheet';
import { ErrorScreen, isChunkLoadError, PageErrorBoundary, reloadForNewVersion } from '@/components/error-boundary';
import { BottomTabs, TabSpace } from '@/components/main-nav';
import { SectionSubTabs } from '@/components/section-subtabs';
import { SiteHeader } from '@/components/site-header';
import { ThemedView } from '@/components/themed-view';
import { TripSaveHost } from '@/components/trip-save';
import { WelcomeHost } from '@/components/welcome-ui';
import { startSession } from '@/lib/api';
import { useScheme } from '@/lib/color-scheme';
import { usePrefsVersion } from '@/lib/prefs';
import { recordPath } from '@/lib/nav-trail';
import { loadDataStatus } from '@/lib/data-status';
import { loadSiteContent, useContentVersion } from '@/lib/site-content';
import { loadTicketLinks, useTicketLinksVersion } from '@/lib/ticket-links';

export default function RootLayout() {
  const scheme = useScheme();
  const pathname = usePathname();
  useEffect(() => recordPath(pathname), [pathname]);
  useEffect(() => startSession(), []);
  useEffect(() => void loadSiteContent().catch(() => undefined), []);
  // Records the weekly re-check took down, and travellers' fixes a source confirmed (data-health.sql).
  useEffect(() => void loadDataStatus().catch(() => undefined), []);
  useEffect(() => void loadTicketLinks().catch(() => undefined), []);
  // Admin-edited content (lounges etc.) lives outside React state, so pages are remounted when it changes.
  const contentVersion = useContentVersion();
  // Likewise for display preferences (12h/24h, miles/km, ...), which are read by plain formatting functions.
  const prefsVersion = usePrefsVersion();
  // Ticket pages the daily matcher found, read by plain lookups (placeTickets) too.
  const ticketsVersion = useTicketLinksVersion();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        {/* Detail pages (an airline, a city...) keep their section's second row of tabs, outside the page scroll. */}
        <SectionSubTabs />
        {/* Each page has its own error boundary inside the Stack, so a crash on one page shows "Something
            went wrong" on that page only and the Stack (with its history) carries on. The outer one is a
            last resort for the Stack itself; resetKey: that crash clears when you go to another page. */}
        <TabSpace>
          <PageErrorBoundary resetKey={pathname}>
            <Stack key={`${contentVersion}-${prefsVersion}-${ticketsVersion}`} screenOptions={{ headerShown: false }} screenLayout={pageLayout} />
          </PageErrorBoundary>
        </TabSpace>
        {/* "Saved · Add to a trip" after a Save bookmark, and the trip picker. */}
        <TripSaveHost />
        {/* Signed out: the sign-up sheet for Save, +, Copy... and the gentle banner after some reading. */}
        <JoinSheetHost />
        {/* The floating Ask AI bubble, bottom right (hidden on /ask and where a page says so). */}
        <AskBubbleHost />
        {/* Phones and tablets: Trips · Explore · + · Alerts · Profile along the bottom. */}
        <BottomTabs />
        {/* New accounts: opens the first-run welcome once (src/app/welcome.tsx). */}
        <WelcomeHost />
      </ThemedView>
    </ThemeProvider>
  );
}

/** Wraps every page in its own error boundary (see above). */
function pageLayout({ children }: { children: React.ReactElement }) {
  return <PageErrorBoundary>{children}</PageErrorBoundary>;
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
