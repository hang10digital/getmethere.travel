import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';

import { useDragScroll } from '@/hooks/use-drag-scroll';

import { JumpButton } from '@/components/jump-menu';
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
import { useSiteMeta } from '@/lib/page-meta';
import { loadDataStatus } from '@/lib/data-status';
import { loadSiteContent, usePageContentVersion } from '@/lib/site-content';
import { loadSiteSettings } from '@/lib/site-settings';
import { loadTicketLinks } from '@/lib/ticket-links';
import { SiteBannerBar } from '@/components/site-banner';
import { TrackingHost } from '@/components/tracking-host';

export default function RootLayout() {
  const scheme = useScheme();
  const pathname = usePathname();
  useEffect(() => recordPath(pathname), [pathname]);
  // Site defaults + this address as canonical on pages that don't set their own tags.
  useSiteMeta();
  useEffect(() => startSession(), []);
  useDragScroll();
  // These three are background top-ups (admin edits, re-check records, ticket matches; all cached in the
  // browser). They wait until the page itself has loaded, so they don't compete with it for the phone's
  // connection (Mark, 2026-12-17: 3-4 s loads).
  useEffect(() => {
    const run = () => {
      void loadSiteContent().catch(() => undefined);
      // Records the weekly re-check took down, and travellers' fixes a source confirmed (data-health.sql).
      void loadDataStatus().catch(() => undefined);
      void loadTicketLinks().catch(() => undefined);
      // Admin switches (Professional plan, Clients tab, site banner); last values are cached in the browser.
      void loadSiteSettings().catch(() => undefined);
    };
    const w = globalThis as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(run, { timeout: 3000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = setTimeout(run, 1500);
    return () => clearTimeout(t);
  }, []);
  // Admin-edited content (lounges etc.) lives outside React state, so pages are remounted when it changes.
  // Settings (AI credits) re-render through their own hook and don't count: see site-content.ts.
  const contentVersion = usePageContentVersion();
  // Likewise for display preferences (12h/24h, miles/km, ...), which are read by plain formatting functions.
  const prefsVersion = usePrefsVersion();
  // New ticket matches (read by plain lookups) show on the next page you open, without remounting this one:
  // a remount restarts every load on the page, which on a first visit felt like a second page load.
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        {/* The admin's site-wide banner (Admin → Messages), when there is one. */}
        <SiteBannerBar />
        {/* Detail pages (an airline, a city...) keep their section's second row of tabs, outside the page scroll. */}
        <SectionSubTabs />
        {/* Each page has its own error boundary inside the Stack, so a crash on one page shows "Something
            went wrong" on that page only and the Stack (with its history) carries on. The outer one is a
            last resort for the Stack itself; resetKey: that crash clears when you go to another page. */}
        <TabSpace>
          <PageErrorBoundary resetKey={pathname}>
            <Stack key={`${contentVersion}-${prefsVersion}`} screenOptions={{ headerShown: false }} screenLayout={pageLayout} />
          </PageErrorBoundary>
        </TabSpace>
        {/* "Saved · Add to a trip" after a Save bookmark, and the trip picker. */}
        <TripSaveHost />
        {/* Signed out: the sign-up sheet for Save, +, Copy... and the gentle banner after some reading. */}
        <JoinSheetHost />
        {/* The floating Ask AI bubble, bottom right (hidden on /ask and where a page says so). */}
        <AskBubbleHost />
        <JumpButton />
        {/* Phones and tablets: Trips · Explore · + · Alerts · Profile along the bottom. */}
        <BottomTabs />
        {/* New accounts: opens the first-run welcome once (src/app/welcome.tsx). */}
        <WelcomeHost />
        {/* Admin → Tracking tags (GA4, Tag Manager, Meta Pixel, pasted code) and the cookie banner. */}
        <TrackingHost />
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
