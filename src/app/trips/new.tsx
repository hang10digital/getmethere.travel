import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { isIsoDate } from '@/lib/dates';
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
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [error, setError] = useState<string | null>(null);

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const submit = async () => {
    if (!title.trim() || !destination.trim()) return setError('Give the trip a name and a destination.');
    if (!isIsoDate(startDate) || !isIsoDate(endDate)) return setError('Dates must look like 2027-04-02.');
    if (endDate < startDate) return setError('The trip has to end on or after the day it starts.');
    try {
      const trip = await createTrip({ title, destination, startDate, endDate, visibility, coverEmoji: emoji });
      router.replace(`/trips/${trip.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.replace('/pricing');
      else setError((e as Error).message);
    }
  };

  return (
    <Screen>
      <ThemedText type="subtitle">New trip</ThemedText>
      <Card>
        <Field label="Trip name" value={title} onChangeText={setTitle} placeholder="Summer in Portugal" />
        <Field label="Destination" value={destination} onChangeText={setDestination} placeholder="Lisbon, Portugal" />
        <Row>
          <Field label="Start date" value={startDate} onChangeText={setStartDate} placeholder="2027-06-01" />
          <Field label="End date" value={endDate} onChangeText={setEndDate} placeholder="2027-06-08" />
        </Row>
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
        <Button label="Create trip" onPress={submit} />
      </Card>
    </Screen>
  );
}
