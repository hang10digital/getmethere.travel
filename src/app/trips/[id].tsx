import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ItemForm } from '@/components/item-form';
import { ItemRow } from '@/components/item-row';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { daysBetween, daysUntil, formatDay, formatRange } from '@/lib/dates';
import { useLoad } from '@/hooks/use-load';
import {
  addItem,
  copyTrip,
  deleteItem,
  deleteTrip,
  inviteMember,
  loadTrip,
  PlanLimitError,
  removeMember,
  updateItem,
  updateTrip,
} from '@/lib/api';
import { itemTime, tripPlaces } from '@/lib/item-types';
import { canEditTrip, selectAuthReady, selectCurrentUser, selectItems, selectTrip, useStore } from '@/lib/store';
import type { ItineraryItem, Trip, User, Visibility } from '@/lib/types';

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
  const authReady = useStore(selectAuthReady);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  // Reload when the signed-in user changes: a private trip only becomes visible once its planner is signed in.
  const { loading } = useLoad(() => loadTrip(id), `${id}:${authReady}:${user?.id ?? ''}`);

  const canView = trip && (trip.visibility !== 'private' || canEditTrip(trip, user?.id ?? null));
  if (!trip && (loading || !authReady)) return null;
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
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const countdown = trip.startDate ? daysUntil(trip.startDate) : null;
  const places = tripPlaces(items);
  const ideas = items.filter((i) => !i.day);
  const byTime = (a: ItineraryItem, b: ItineraryItem) => itemTime(a).localeCompare(itemTime(b));

  const renderItem = (item: ItineraryItem) =>
    editingId === item.id ? (
      <ItemForm
        key={item.id}
        initial={item}
        onCancel={() => setEditingId(null)}
        onSave={async (input) => {
          await updateItem(trip.id, item.id, input);
          setEditingId(null);
        }}
      />
    ) : (
      <ItemRow
        key={item.id}
        item={item}
        onEdit={editable ? () => setEditingId(item.id) : undefined}
        onDelete={editable ? () => run(() => deleteItem(trip.id, item.id)) : undefined}
      />
    );

  const run = (action: () => Promise<unknown>) => action().catch((e: Error) => setError(e.message));

  const onCopy = async () => {
    if (!user) return router.push('/sign-in');
    try {
      const copyId = await copyTrip(trip.id);
      router.replace(`/trips/${copyId}`);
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
          {[
            places.slice(0, 4).join(', ') + (places.length > 4 ? ` and ${places.length - 4} more` : ''),
            trip.startDate && trip.endDate ? formatRange(trip.startDate, trip.endDate) : '',
            countdown !== null ? (countdown === 0 ? 'Leaving today!' : `${countdown} days to go`) : '',
          ]
            .filter(Boolean)
            .join(' · ') || (editable ? 'Start adding flights, stays and things to do below.' : 'Nothing planned yet.')}
        </ThemedText>
      </View>

      {!editable && <Button label="Copy to my trips" onPress={onCopy} />}
      <ErrorText message={error} />


      <View style={{ gap: Spacing.three }}>
        {days.map((day, index) => {
          const dayItems = items.filter((i) => i.day === day).sort(byTime);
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
                dayItems.map(renderItem)
              )}
            </Card>
          );
        })}
        {ideas.length > 0 && (
          <Card>
            <ThemedText type="smallBold" style={{ fontSize: 16 }}>
              Ideas · not scheduled yet
            </ThemedText>
            {ideas.map(renderItem)}
          </Card>
        )}
      </View>

      {editable && <ItemForm defaultDay={trip.endDate} onSave={(input) => addItem(trip.id, input)} />}

      {isOwner && (
        <Card>
          <ThemedText type="smallBold">Who can see it</ThemedText>
          <Row>
            {VISIBILITY.map((v) => (
              <Chip
                key={v.value}
                label={v.label}
                selected={trip.visibility === v.value}
                onPress={() => run(() => updateTrip(trip.id, { visibility: v.value }))}
              />
            ))}
          </Row>
        </Card>
      )}

      {editable && <Members trip={trip} isOwner={isOwner} />}

      {isOwner && (
        <Button
          label="Delete trip"
          variant="danger"
          onPress={() =>
            run(async () => {
              await deleteTrip(trip.id);
              router.replace('/trips');
            })
          }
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

  const invite = async () => {
    try {
      await inviteMember(trip.id, email);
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
            {m.name}
            {m.email ? ` · ${m.email}` : ''}
          </ThemedText>
          {isOwner && (
            <Pressable onPress={() => removeMember(trip.id, m.id).catch((e: Error) => setError(e.message))}>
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
