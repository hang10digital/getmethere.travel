import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import { SiteHeader } from '@/components/site-header';
import { ThemedView } from '@/components/themed-view';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ThemedView style={{ flex: 1 }}>
        <SiteHeader />
        <Stack screenOptions={{ headerShown: false }} />
      </ThemedView>
    </ThemeProvider>
  );
}
