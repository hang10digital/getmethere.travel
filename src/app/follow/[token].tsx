import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Screen } from '@/components/ui';
import { Accent, Danger, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDay } from '@/lib/dates';
import { answerFollow, loadFollowPage, type FollowFlight, type FollowPage } from '@/lib/flight-alerts';
import { statusLine } from '@/lib/flight-status';

const AMBER = '#B7791F';
const REFRESH_MS = 2 * 60_000;

/**
 * Someone's flights, for the people they share them with (Alerts → Share my flights): family from the email link,
 * travel friends from their 🔔. No sign-in: the link is the key. Only flights (when, where, live status), never trips
 * or stays. Email followers say yes here (a button, not the link itself, so mail scanners can't sign them up) and can stop.
 */
export default function FollowScreen() {
  const { token, confirm, stop } = useLocalSearchParams<{ token: string; confirm?: string; stop?: string }>();
  const theme = useTheme();
  const [page, setPage] = useState<FollowPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const load = useCallback(() => {
    loadFollowPage(token)
      .then((p) => {
        setPage(p);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [token]);
  useEffect(() => {
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const answer = async (op: 'confirm' | 'stop') => {
    setBusy(true);
    try {
      const r = await answerFollow(token, op);
      setPage((p) => (p ? { ...p, status: r.status } : p));
      setDone(op === 'confirm' ? 'Done. We’ll email you on travel days only.' : 'Done. You won’t get any more emails.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!page) {
    return (
      <Screen>
        {error ? <ErrorText message={error} /> : <ThemedText themeColor="textSecondary">Loading…</ThemedText>}
      </Screen>
    );
  }

  const ask = page.byEmail && (page.status === 'pending' || (page.status === 'off' && confirm === '1'));
  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">{page.name}’s flights</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {page.name} shares these with you. Times are local at each airport, and live status shows up on the day.
        </ThemedText>
      </View>

      {ask ? (
        <View style={[styles.ask, { borderColor: Accent + '66' }]}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            Get an email when {page.name}’s flights take off, land, or are delayed or cancelled?
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Only on travel days. You can stop any time from any of the emails.
          </ThemedText>
          <Button label={busy ? 'Saving…' : 'Yes, send me updates'} onPress={() => answer('confirm')} disabled={busy} />
        </View>
      ) : null}
      {page.byEmail && page.status === 'on' && stop === '1' && !done ? (
        <View style={[styles.ask, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold">Stop the emails about {page.name}’s flights?</ThemedText>
          <Button label={busy ? 'Saving…' : 'Stop emails'} variant="secondary" onPress={() => answer('stop')} disabled={busy} />
        </View>
      ) : null}
      {done ? (
        <ThemedText type="small" style={{ color: Accent }}>
          {done}
        </ThemedText>
      ) : null}
      <ErrorText message={error} />

      {page.flights.length ? (
        <View style={{ gap: Spacing.two }}>
          {page.flights.map((f) => (
            <FlightCard key={f.key} f={f} />
          ))}
        </View>
      ) : (
        <ThemedText themeColor="textSecondary">No flights in the next two weeks.</ThemedText>
      )}
      {page.byEmail && page.status === 'on' && stop !== '1' ? (
        <ThemedText type="small" themeColor="textSecondary" onPress={() => answer('stop')} style={{ marginTop: Spacing.three }}>
          Stop emails about {page.name}’s flights
        </ThemedText>
      ) : null}
    </Screen>
  );
}

function FlightCard({ f }: { f: FollowFlight }) {
  const theme = useTheme();
  const line = statusLine(f.live);
  const color = line?.tone === 'bad' ? Danger : line?.tone === 'warn' ? AMBER : Accent;
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.cardHead}>
        <ThemedText type="small" themeColor="textSecondary">
          {formatDay(f.depDay)} · {f.number}
          {f.airline ? ` · ${f.airline}` : ''}
        </ThemedText>
        {line ? (
          <ThemedText type="smallBold" style={{ color }}>
            {line.text}
          </ThemedText>
        ) : null}
      </View>
      <View style={styles.route}>
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold" style={{ fontSize: 22 }}>
            {f.depLocal}
          </ThemedText>
          <ThemedText type="small">
            {f.fromCity} ({f.from})
          </ThemedText>
        </View>
        <ThemedText themeColor="textSecondary" style={{ fontSize: 18 }}>
          ✈︎
        </ThemedText>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <ThemedText type="smallBold" style={{ fontSize: 22 }}>
            {f.arrLocal || '—'}
          </ThemedText>
          <ThemedText type="small" style={{ textAlign: 'right' }}>
            {f.toCity} {f.to ? `(${f.to})` : ''}
          </ThemedText>
        </View>
      </View>
      {f.live?.state === 'landed' && f.live.arrTerminal ? (
        <ThemedText type="small" themeColor="textSecondary">
          Arrived at terminal {f.live.arrTerminal}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.two },
  route: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
});
