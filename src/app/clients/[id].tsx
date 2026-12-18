import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { ClientForm } from '@/components/client-ui';
import { ClientInitial, ClientTripRow, useClientBoard } from '@/components/clients-board';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { updateTrip } from '@/lib/api';
import { usePageTitle } from '@/lib/nav-trail';
import { deleteClient, isPro } from '@/lib/pro';
import { formatPhone, phoneHref } from '@/lib/phone';
import { selectAuthReady, useStore } from '@/lib/store';

/** /clients/<id>: one client, their trips (newest first) and starting another trip for them. */
export default function ClientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const authReady = useStore(selectAuthReady);
  const board = useClientBoard();
  const client = board.clients?.find((c) => c.id === id);
  usePageTitle(client?.name ?? 'Client');
  const [editing, setEditing] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [query, setQuery] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authReady) return null;
  if (!board.user) return <Redirect href="/sign-in" />;
  if (!isPro(board.user.plan)) return <Redirect href="/clients" />;
  if (!board.clients) return null;
  if (!client)
    return (
      <Screen>
        <Card>
          <ThemedText type="smallBold">Client not found</ThemedText>
          <Button label="All clients" variant="secondary" onPress={() => router.replace('/clients' as never)} />
        </Card>
      </Screen>
    );

  const trips = board.tripsOf(client.id);
  // Your own trips not yet marked for a client, to add to this one.
  const q = query.trim().toLowerCase();
  const loose = board.owned.filter((t) => !t.clientId && !t.isTemplate && (!q || t.title.toLowerCase().includes(q))).slice(0, 12);
  const run = async (job: () => Promise<unknown>) => {
    setError(null);
    try {
      await job();
    } catch (e) {
      setError(/client_id|schema cache/.test((e as Error).message) ? 'Clients need a database update first: run planner-clients.sql.' : (e as Error).message);
    }
  };

  return (
    <Screen>
      <Pressable onPress={() => router.push('/clients' as never)} hitSlop={8} style={{ alignSelf: 'flex-start' }} accessibilityRole="link">
        <ThemedText type="small" themeColor="textSecondary">
          ‹ All clients
        </ThemedText>
      </Pressable>

      {editing ? (
        <Card>
          <ClientForm
            initial={client}
            onCancel={() => setEditing(false)}
            onSaved={(c) => {
              board.setClients(board.clients!.map((x) => (x.id === c.id ? c : x)));
              setEditing(false);
            }}
          />
        </Card>
      ) : (
        <View style={styles.head}>
          <ClientInitial name={client.name} size={64} />
          <View style={{ flex: 1, gap: 4, minWidth: 220 }}>
            <ThemedText type="subtitle" style={{ fontSize: 28, lineHeight: 34 }}>
              {client.name}
            </ThemedText>
            <View style={styles.contacts}>
              {client.email ? <ContactLink label={client.email} onPress={() => Linking.openURL(`mailto:${client.email}`)} /> : null}
              {client.phone ? <ContactLink label={formatPhone(client.phone) ?? client.phone} onPress={() => Linking.openURL(phoneHref(client.phone) ?? `tel:${client.phone}`)} /> : null}
              <ContactLink label="Edit" quiet onPress={() => setEditing(true)} />
            </View>
            {client.note ? (
              <ThemedText type="small" themeColor="textSecondary">
                {client.note}
              </ThemedText>
            ) : null}
          </View>
        </View>
      )}

      <Card>
        <View style={styles.cardHead}>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            Trips{trips.length ? ` (${trips.length})` : ''}
          </ThemedText>
          <Row>
            <Button label={`+ New trip for ${client.name.replace(/^the\s+/i, '').split(' ')[0]}`} onPress={() => router.push(`/trips/new?client=${client.id}` as never)} />
            <Button label="Add an existing trip" variant="secondary" onPress={() => setAttaching(!attaching)} />
          </Row>
        </View>
        {attaching ? (
          <View style={{ gap: Spacing.two }}>
            <Field label="Your trips without a client" value={query} onChangeText={setQuery} placeholder="Search by name" />
            <Row>
              {loose.length ? (
                loose.map((t) => (
                  <Chip
                    key={t.id}
                    label={t.title}
                    onPress={() =>
                      void run(async () => {
                        await updateTrip(t.id, { clientId: client.id });
                        setAttaching(false);
                      })
                    }
                  />
                ))
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  No trips to add.
                </ThemedText>
              )}
            </Row>
          </View>
        ) : null}
        {trips.length ? (
          trips.map((t) => (
            <ClientTripRow key={t.id} trip={t} items={board.items.filter((i) => i.tripId === t.id)} link={board.linkOf(t.id)} unread={board.unread[t.id]} />
          ))
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            No trips yet. Start one, or add a trip you&apos;ve already made. Then send {client.name} their private link from the trip&apos;s Clients tab.
          </ThemedText>
        )}
        <ErrorText message={error} />
      </Card>

      <View style={{ alignSelf: 'flex-start' }}>
        <Button
          label={confirming ? `Remove ${client.name}? Their trips stay.` : 'Remove client'}
          variant={confirming ? 'danger' : 'dangerOutline'}
          size="sm"
          onPress={() =>
            confirming
              ? void run(async () => {
                  await deleteClient(client.id);
                  router.replace('/clients' as never);
                })
              : setConfirming(true)
          }
        />
      </View>
    </Screen>
  );
}

function ContactLink({ label, onPress, quiet }: { label: string; onPress: () => void; quiet?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="link">
      <ThemedText type="small" themeColor={quiet ? 'textSecondary' : undefined} style={quiet ? undefined : { color: Accent, fontWeight: '600' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap' },
  contacts: { flexDirection: 'row', gap: Spacing.four, flexWrap: 'wrap' },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
});
