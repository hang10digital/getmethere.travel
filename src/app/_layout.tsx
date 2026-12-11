import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';

import { SiteHeader } from '@/components/site-header';
import { ThemedView } from '@/components/themed-view';
import { startSession } from '@/lib/api';
import { useScheme } from '@/lib/color-scheme';

export default function RootLayout() {
  const scheme = useScheme();
  useEffect(() => startSession(), []);
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        <Stack screenOptions={{ headerShown: false }} />
      </ThemedView>
    </ThemeProvider>
  );
}
