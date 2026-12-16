import { Link, Redirect } from 'expo-router';
import { Pressable } from 'react-native';

import { ProfileView } from '@/components/profile-view';
import { ShareProfile } from '@/components/profile-share';
import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadMyTrips, loadProfile } from '@/lib/api';
import { profilePath } from '@/lib/profile';
import { selectAuthReady, selectCurrentUser, selectMyTripsAll, useStore } from '@/lib/store';

/**
 * Your own profile, the way you'd show it off: every trip you're on (private ones marked), with Edit,
 * Share and Settings. Account details, privacy and preferences live on /settings.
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
        actions={
          <>
            <Link href="/profile/edit" asChild>
              <Pressable hitSlop={6} style={{ borderWidth: 1, borderColor: Accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 }}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Edit profile
                </ThemedText>
              </Pressable>
            </Link>
            <ShareProfile user={user} own />
            <QuietLink href={profilePath(user)} label="View as others see it" muted />
            <QuietLink href="/family" label="Your family" muted />
            <QuietLink href="/settings" label="Settings" muted />
          </>
        }
      />
    </Screen>
  );
}

function QuietLink({ href, label, muted }: { href: string; label: string; muted?: boolean }) {
  return (
    <Link href={href as never} asChild>
      <Pressable hitSlop={8}>
        <ThemedText type={muted ? 'small' : 'smallBold'} themeColor={muted ? 'textSecondary' : undefined} style={muted ? undefined : { color: Accent }}>
          {label}
        </ThemedText>
      </Pressable>
    </Link>
  );
}
