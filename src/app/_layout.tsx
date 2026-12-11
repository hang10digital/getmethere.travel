import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';

import { SiteHeader } from '@/components/site-header';
import { ThemedView } from '@/components/themed-view';
import { startSession } from '@/lib/api';

export default function RootLayout() {
  useEffect(() => startSession(), []);
  return (
    <ThemeProvider value={DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        <Stack screenOptions={{ headerShown: false }} />
      </ThemedView>
    </ThemeProvider>
  );
}
