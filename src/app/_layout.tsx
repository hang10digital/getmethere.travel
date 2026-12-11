import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { SiteHeader } from '@/components/site-header';
import { ThemedView } from '@/components/themed-view';
import { startSession } from '@/lib/api';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  useEffect(() => startSession(), []);
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        <Stack screenOptions={{ headerShown: false }} />
      </ThemedView>
    </ThemeProvider>
  );
}
