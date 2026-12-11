import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AddItemForm } from '@/components/add-item-form';
import { ItemRow, itemTime } from '@/components/item-row';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { daysBetween, daysUntil, formatDay, formatRange } from '@/lib/dates';
import {
  canEditTrip,
  copyTrip,
  deleteItem,
  deleteTrip,
  inviteMember,
  PlanLimitError,
  removeMember,
  selectCurrentUser,
  selectItems,
  selectTrip,
  updateTrip,
  useStore,
} from '@/lib/store';
import type { Trip, User, Visibility } from '@/lib/types';

const VISIBILITY: { value: Visibility; label: string }[] = [
  { value: 'private', label: 'Private' },
  { value: 'unlisted', label: 'Link only' },
  { value: 'public', label: 'Public' },
];

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useStore(selectTrip(id), id);
  const items = useStore(selectItems(id), id);
  const user = useStore(selectCurrentUser);
  const [error, setError] = useState<string | null>(null);

  const canView = trip && (trip.visibility !== 'private' || canEditTrip(trip, user?.id ?? null));
  if (!trip || !canView) {
    return (
      <Screen>
        <ThemedText type="subtitle">Trip not found</ThemedText>
        <ThemedText themeColor="textSecondary">It may be private, or it was deleted.</ThemedText>
      </Screen>
    );
  }

  const editable = canEditTrip(trip, user?.id ?? null);
  const isOwner = user?.id === trip.ownerId;
  const days = daysBetween(trip.startDate, trip.endDate);
  const countdown = daysUntil(trip.startDate);

  const onCopy = () => {
    if (!user) return router.push('/sign-in');
    try {
      const copy = copyTrip(trip.id);
      router.replace(`/trips/${copy.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    }
  };

  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText style={{ fontSize: 48, lineHeight: 56 }}>{trip.coverEmoji}</ThemedText>
        <ThemedText type="subtitle">{trip.title}</ThemedText>
        <ThemedText themeColor="textSecondary">
          {trip.destination} · {formatRange(trip.startDate, trip.endDate)}
          {countdown !== null ? ` · ${countdown === 0 ? 'Leaving today!' : `${countdown} days to go`}` : ''}
        </ThemedText>
      </View>

      {!editable && (
        <Row>
          <Button label="Copy to my trips" onPress={onCopy} />
          <ErrorText message={error} />
        </Row>
      )}

      {isOwner && (
        <Card>
          <ThemedText type="smallBold">Who can see it</ThemedText>
          <Row>
            {VISIBILITY.map((v) => (
              <Chip
                key={v.value}
                label={v.label}
                selected={trip.visibility === v.value}
                onPress={() => updateTrip(trip.id, { visibility: v.value })}
              />
            ))}
          </Row>
        </Card>
      )}

      {editable && <Members trip={trip} isOwner={isOwner} />}

      <View style={{ gap: Spacing.three }}>
        {days.map((day, index) => {
          const dayItems = items.filter((i) => i.day === day).sort((a, b) => itemTime(a).localeCompare(itemTime(b)));
          return (
            <Card key={day}>
              <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                Day {index + 1} · {formatDay(day)}
              </ThemedText>
              {dayItems.length === 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Nothing planned yet.
                </ThemedText>
              ) : (
                dayItems.map((item) => (
                  <ItemRow key={item.id} item={item} onDelete={editable ? () => deleteItem(item.id) : undefined} />
                ))
              )}
            </Card>
          );
        })}
      </View>

      {editable && <AddItemForm tripId={trip.id} days={days} />}

      {isOwner && (
        <Button
          label="Delete trip"
          variant="danger"
          onPress={() => {
            deleteTrip(trip.id);
            router.replace('/trips');
          }}
        />
      )}
    </Screen>
  );
}

function Members({ trip, isOwner }: { trip: Trip; isOwner: boolean }) {
  const owner = useStore((s) => s.users.find((u) => u.id === trip.ownerId) ?? null, trip.ownerId);
  const members = useStore(
    (s) => trip.memberIds.map((id) => s.users.find((u) => u.id === id)).filter((u): u is User => !!u),
    trip.memberIds.join(','),
  );
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const invite = () => {
    try {
      inviteMember(trip.id, email);
      setEmail('');
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card>
      <ThemedText type="smallBold">Planning together</ThemedText>
      <ThemedText type="small">
        {owner?.name ?? 'Owner'} (owner)
      </ThemedText>
      {members.map((m) => (
        <Row key={m.id} style={{ justifyContent: 'space-between' }}>
          <ThemedText type="small">
            {m.name} · {m.email}
          </ThemedText>
          {isOwner && (
            <Pressable onPress={() => removeMember(trip.id, m.id)}>
              <ThemedText type="small" themeColor="textSecondary">
                Remove
              </ThemedText>
            </Pressable>
          )}
        </Row>
      ))}
      <Row>
        <Field
          label="Invite by email"
          value={email}
          onChangeText={setEmail}
          placeholder="friend@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
          onSubmitEditing={invite}
        />
        <Button label="Invite" variant="secondary" onPress={invite} />
      </Row>
      <ErrorText message={error} />
    </Card>
  );
}
