import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';

import { SiteHeader } from '@/components/site-header';
import { ThemedView } from '@/components/themed-view';
import { startSession } from '@/lib/api';
import { useScheme } from '@/lib/color-scheme';
import { loadSiteContent, useContentVersion } from '@/lib/site-content';

export default function RootLayout() {
  const scheme = useScheme();
  useEffect(() => startSession(), []);
  useEffect(() => void loadSiteContent().catch(() => undefined), []);
  // Admin-edited content (lounges etc.) lives outside React state, so pages are remounted when it changes.
  const contentVersion = useContentVersion();
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        <Stack key={contentVersion} screenOptions={{ headerShown: false }} />
      </ThemedView>
    </ThemeProvider>
  );
}
