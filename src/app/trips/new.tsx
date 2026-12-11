import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { createTrip, PlanLimitError } from '@/lib/api';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { Visibility } from '@/lib/types';

const EMOJIS = ['✈️', '🏝️', '🏔️', '🗺️', '🏙️', '🚗', '🎒', '🌋'];
const VISIBILITY: { value: Visibility; label: string }[] = [
  { value: 'private', label: 'Private' },
  { value: 'unlisted', label: 'Anyone with the link' },
  { value: 'public', label: 'Public in Discover' },
];

export default function NewTripScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [error, setError] = useState<string | null>(null);

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const submit = async () => {
    if (!title.trim()) return setError('Give your trip a name.');
    try {
      const trip = await createTrip({ title, visibility, coverEmoji: emoji });
      router.replace(`/trips/${trip.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.replace('/pricing');
      else setError((e as Error).message);
    }
  };

  return (
    <Screen narrow>
      <ThemedText type="subtitle">New trip</ThemedText>
      <Card>
        <Field
          label="Trip name"
          value={title}
          onChangeText={setTitle}
          placeholder="Summer in Portugal"
          autoFocus
          onSubmitEditing={submit}
        />
        <ThemedText type="small" themeColor="textSecondary">
          That&apos;s all you need. Dates and places fill in as you add flights, stays and things to do.
        </ThemedText>
        <ThemedText type="smallBold">Cover</ThemedText>
        <Row>
          {EMOJIS.map((e) => (
            <Chip key={e} label={e} selected={e === emoji} onPress={() => setEmoji(e)} />
          ))}
        </Row>
        <ThemedText type="smallBold">Who can see it</ThemedText>
        <Row>
          {VISIBILITY.map((v) => (
            <Chip key={v.value} label={v.label} selected={v.value === visibility} onPress={() => setVisibility(v.value)} />
          ))}
        </Row>
        <ErrorText message={error} />
        <Button label="Start planning" onPress={submit} />
      </Card>
    </Screen>
  );
}
