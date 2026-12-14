import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ClientForm, StatusPill } from '@/components/client-ui';
import { ClientInitial, leadTrip, NewBadge, useClientBoard } from '@/components/clients-board';
import { ProUpsell } from '@/components/client-panel';
import { ThemedText } from '@/components/themed-text';
import { shortRange } from '@/components/trip-card';
import { Button, Card, ErrorText, Field, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageTitle } from '@/lib/nav-trail';
import { isPro, linkStatus } from '@/lib/pro';
import { selectAuthReady, useStore } from '@/lib/store';

/**
 * /clients: the people a planner plans trips for (Professional plan). Like travel friends, but they don't need an
 * account: each client with their trips, whether they've seen and approved them, and anything new they said.
 * Deliberately not a CRM: no pipeline, no invoices. Tap a client for their trips and to start a new one.
 */
export default function ClientsScreen() {
  usePageTitle('Clients');
  const authReady = useStore(selectAuthReady);
  const board = useClientBoard();
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  if (!authReady) return null;
  if (!board.user) return <Redirect href="/sign-in" />;
  if (!isPro(board.user.plan))
    return (
      <Screen>
        <ThemedText type="subtitle">Clients</ThemedText>
        <ProUpsell />
      </Screen>
    );

  const today = new Date().toISOString().slice(0, 10);
  const q = query.trim().toLowerCase();
  const clients = (board.clients ?? []).filter((c) => !q || c.name.toLowerCase().includes(q) || c.email?.includes(q));
  // Clients with something new first, then the soonest trip, then by name.
  const rows = clients
    .map((c) => {
      const trips = board.tripsOf(c.id);
      const unread = trips.reduce((n, t) => n + (board.unread[t.id] ?? 0), 0);
      const lead = leadTrip(trips, today);
      return { c, trips, unread, lead };
    })
    .sort((a, b) => Number(!!b.unread) - Number(!!a.unread) || (a.lead?.startDate ?? '9999').localeCompare(b.lead?.startDate ?? '9999') || a.c.name.localeCompare(b.c.name));

  return (
    <Screen>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: Spacing.one, minWidth: 240 }}>
          <ThemedText type="subtitle">Clients</ThemedText>
          <ThemedText themeColor="textSecondary">Everyone you plan for, with their trips and where each one stands.</ThemedText>
        </View>
        {!adding ? <Button label="+ Add client" onPress={() => setAdding(true)} /> : null}
      </View>

      {adding ? (
        <Card>
          <ThemedText type="smallBold">New client</ThemedText>
          <ClientForm
            onCancel={() => setAdding(false)}
            onSaved={(c) => {
              setAdding(false);
              board.setClients([...(board.clients ?? []), c]);
              router.push(`/clients/${c.id}` as never);
            }}
          />
        </Card>
      ) : null}

      <ErrorText message={board.error} />

      {board.clients && board.clients.length > 6 ? <Field label="Find a client" value={query} onChangeText={setQuery} placeholder="Name or email" /> : null}

      {board.clients && !board.clients.length && !adding ? (
        <Card>
          <ThemedText type="smallBold">Add your first client</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            A client is anyone you plan a trip for. They don&apos;t need an account: you send them a private link to their trip, and see here
            whether they&apos;ve opened it, what they picked and when they approve it.
          </ThemedText>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button label="+ Add client" onPress={() => setAdding(true)} />
          </View>
        </Card>
      ) : null}

      <View style={{ gap: Spacing.two }}>
        {rows.map(({ c, trips, unread, lead }) => {
          const link = lead ? board.linkOf(lead.id) : undefined;
          return (
            <Pressable
              key={c.id}
              onPress={() => router.push(`/clients/${c.id}` as never)}
              accessibilityRole="link"
              style={({ pressed }) => [styles.row, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ClientInitial name={c.name} />
              <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {c.name}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {trips.length
                    ? `${trips.length === 1 ? '1 trip' : `${trips.length} trips`} · ${lead!.title}${lead!.startDate && lead!.endDate ? `, ${shortRange(lead!.startDate, lead!.endDate)}` : ''}`
                    : c.email || 'No trips yet'}
                </ThemedText>
              </View>
              {link ? <StatusPill status={linkStatus(link)} small /> : null}
              {unread ? <NewBadge n={unread} /> : null}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.three, flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 16, padding: Spacing.three },
});
