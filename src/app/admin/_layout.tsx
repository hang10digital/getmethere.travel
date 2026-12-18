import { Redirect, Stack } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Card, Screen } from '@/components/ui';
import { useIsAdmin } from '@/lib/admin';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import { markAdminBrowser } from '@/lib/tracking';

/**
 * Admin area. This check only decides what to render: every admin read and write is a database
 * function that refuses non-admins on its own.
 */
export default function AdminLayout() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const isAdmin = useIsAdmin(user?.id);
  if (!authReady || (user && isAdmin === null)) return null;
  if (!user) return <Redirect href="/sign-in" />;
  if (!isAdmin) {
    return (
      <Screen>
        <Card>
          <ThemedText type="smallBold">Admins only</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            This page is for site admins. If you should have access, ask an admin to add you.
          </ThemedText>
        </Card>
      </Screen>
    );
  }
  // Admins' visits shouldn't count in Analytics or the Pixel (Admin → Tracking can turn this browser back on).
  markAdminBrowser();
  return <Stack screenOptions={{ headerShown: false }} />;
}
