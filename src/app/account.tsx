import { Redirect, router, type Href } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { LineIcon } from '@/components/line-icon';
import { ProfileView } from '@/components/profile-view';
import { RoundIcon, ShareProfile } from '@/components/profile-share';
import { ThemedText } from '@/components/themed-text';
import { Screen, useButtonStyle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadMyTrips, loadProfile } from '@/lib/api';
import { profilePath } from '@/lib/profile';
import { selectAuthReady, selectCurrentUser, selectMyTripsAll, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

/**
 * Your own profile, the way you'd show it off: every trip you're on (private ones marked), with Edit,
 * Share and View as others see it. Everything you manage (profile details, privacy, travel info, wallet, notifications,
 * preferences, plan) lives in the Settings tabs (/settings/<tab>).
 */
export default function AccountScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const trips = useStore(selectMyTripsAll);
  useLoad(() => Promise.all([loadMyTrips(), user ? loadProfile(user.id) : null, user ? loadFollows(user.id) : null]), user?.id ?? '');
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  return (
    <Screen>
      <ProfileView
        user={user}
        trips={trips}
        own
        actions={<OwnActions user={user} />}
      />
    </Screen>
  );
}

/**
 * One tidy row: Edit profile (full width on phones), a share icon, and an eye icon to see your profile the
 * way others do. Settings isn't repeated here: Edit profile opens it, and it's in the account menu too.
 */
function OwnActions({ user }: { user: User }) {
  const phone = useWindowDimensions().width < 600;
  const look = useButtonStyle('secondary', 'sm');
  return (
    <View style={[styles.row, phone && { width: '100%' }]}>
      <Pressable
        onPress={() => router.push('/settings/profile')}
        accessibilityRole="link"
        style={({ pressed }) => [look.container, styles.edit, phone && { flex: 1 }, pressed && { opacity: 0.8 }]}>
        <LineIcon name="pencil" color={look.text} size={14} />
        <ThemedText type="smallBold" style={{ color: look.text }}>
          Edit profile
        </ThemedText>
      </Pressable>
      <ShareProfile user={user} own icon />
      <RoundIcon name="eye" label="View as others see it" href={profilePath(user) as Href} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingVertical: 0, alignSelf: 'center' },
});
