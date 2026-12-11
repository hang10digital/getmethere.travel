import { Redirect, router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Row, Screen } from '@/components/ui';
import { planById } from '@/lib/plans';
import { resetDemo, selectCurrentUser, selectOwnedTripCount, signOut, useStore } from '@/lib/store';

export default function AccountScreen() {
  const user = useStore(selectCurrentUser);
  const owned = useStore(selectOwnedTripCount);
  if (!user) return <Redirect href="/sign-in" />;
  const plan = planById(user.plan);

  return (
    <Screen>
      <ThemedText type="subtitle">{user.name}</ThemedText>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">
          {user.email}
          {user.homeCity ? ` · ${user.homeCity}` : ''}
        </ThemedText>
        <ThemedText>
          Plan: <ThemedText type="smallBold">{plan.name}</ThemedText> · {owned}
          {plan.tripLimit === null ? ' trips' : ` of ${plan.tripLimit} trips used`}
        </ThemedText>
        <Row>
          <Button label="Change plan" onPress={() => router.push('/pricing')} />
          <Button
            label="Sign out"
            variant="secondary"
            onPress={() => {
              signOut();
              router.replace('/');
            }}
          />
          <Button
            label="Reset demo data"
            variant="danger"
            onPress={() => {
              resetDemo();
              router.replace('/');
            }}
          />
        </Row>
      </Card>
    </Screen>
  );
}
