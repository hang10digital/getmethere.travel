import { Link, Redirect, router } from 'expo-router';
import { Pressable } from 'react-native';

import { ProfileView } from '@/components/profile-view';
import { ThemedText } from '@/components/themed-text';
import { CardAction } from '@/components/trip-card';
import { Button, Card, Row, Screen } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { loadFollows, loadMyTrips, loadProfile, mode, signOut } from '@/lib/api';
import { planById } from '@/lib/plans';
import { resetDemo, selectAuthReady, selectCurrentUser, selectOwnedTripCount, useStore, type State } from '@/lib/store';

/** Trips you own, public first, then newest first. */
const selectOwnTrips = (s: State) =>
  s.trips
    .filter((t) => t.ownerId === s.currentUserId)
    .sort((a, b) => Number(b.visibility === 'public') - Number(a.visibility === 'public') || b.createdAt.localeCompare(a.createdAt));

/** Your own traveller profile, with your account and plan underneath. */
export default function AccountScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const owned = useStore(selectOwnedTripCount);
  const trips = useStore(selectOwnTrips);
  useLoad(() => Promise.all([loadMyTrips(), user ? loadProfile(user.id) : null, user ? loadFollows(user.id) : null]), user?.id ?? '');
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  const plan = planById(user.plan);

  return (
    <Screen>
      <ProfileView
        user={user}
        trips={trips}
        own
        actions={
          <>
            <Link href="/profile/edit" asChild>
              <Pressable hitSlop={8}>
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  Edit profile
                </ThemedText>
              </Pressable>
            </Link>
            <CardAction label="Cards & memberships" onPress={() => router.push('/wallet')} />
            <CardAction label="Travel friends" onPress={() => router.push('/friends')} />
            <CardAction label="Find travellers" onPress={() => router.push('/people')} />
            <CardAction label="View as others see it" onPress={() => router.push(`/people/${user.id}`)} />
            <CardAction label="Help & support" onPress={() => router.push('/support')} />
          </>
        }
      />
      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          Signed in as {user.email}
        </ThemedText>
        <ThemedText>
          Plan: <ThemedText type="smallBold">{plan.name}</ThemedText> · {owned}
          {plan.tripLimit === null ? ' trips' : ` of ${plan.tripLimit} trips used`}
        </ThemedText>
        <Row>
          <Button label="Change plan" variant="secondary" onPress={() => router.push('/pricing')} />
          <Button
            label="Sign out"
            variant="secondary"
            onPress={async () => {
              await signOut();
              router.replace('/');
            }}
          />
          {mode === 'demo' && (
            <Button
              label="Reset demo data"
              variant="danger"
              onPress={() => {
                resetDemo();
                router.replace('/');
              }}
            />
          )}
        </Row>
      </Card>
    </Screen>
  );
}
