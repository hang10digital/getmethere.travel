import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Action, ListRow, Stat, StatGrid } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { decidePlaceCandidate, loadPlaceCandidates, runPlaceJob, type PlaceCandidates } from '@/lib/admin';
import type { AiSettings } from '@/lib/ai-settings';

const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;
const when = (at: string) => new Date(at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/**
 * Admin → AI "AI-suggested places": places the AI planner suggests that aren't in our catalog get added by a
 * nightly job once they're popular and verified (free on Wikidata, else one Google lookup per place, ever,
 * under the monthly cap). The numbers are saved with the page's Save; the rest is live.
 */
export function AiPlaces({ value, onChange, box }: { value: AiSettings['places']; onChange: (v: AiSettings['places']) => void; box: (props: { value: number; onChange: (v: number) => void; label: string; prefix?: string; suffix?: string; width?: number }) => ReactNode }) {
  const [data, setData] = useState<PlaceCandidates | null>(null);
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const { error } = useLoad(() => loadPlaceCandidates().then(setData), `place-candidates:${version}`);

  const runNow = async () => {
    setRunning(true);
    setRunError(null);
    setNote(null);
    try {
      const r = await runPlaceJob();
      setNote(`Checked ${r.checked}: ${r.added} added, ${r.rejected} not found, ${r.exceptions} unclear, ${r.googleCalls} Google lookups, ${r.hidden} hidden.${r.notes.length ? ` ${r.notes.join(' ')}` : ''}`);
      setVersion((v) => v + 1);
    } catch (e) {
      setRunError((e as Error).message);
    } finally {
      setRunning(false);
    }
  };

  const decide = async (id: number, add: boolean) => {
    await decidePlaceCandidate(id, add);
    setVersion((v) => v + 1);
  };

  const capCents = value.googleCapUsd * 100;
  const spent = data?.spentCents ?? 0;
  const last = data?.runs[0];

  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          AI-suggested places
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          When the AI suggests a place we don’t have, it waits here. Every night the popular ones are checked for free on Wikidata and added. Only if Wikidata can’t confirm one, Google is asked once for that place, ever (about 3¢), and never past the monthly cap. Places nobody uses after 6 months, or that travellers vote down, are hidden again.
        </ThemedText>
      </View>

      <View style={{ gap: Spacing.two }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three }}>
          {box({ value: value.googleCapUsd, onChange: (v) => onChange({ ...value, googleCapUsd: Math.round(v) }), label: 'Google monthly cap', prefix: 'Google cap $', suffix: 'a month', width: 80 })}
          <ThemedText type="small" themeColor="textSecondary">
            ≈ {Math.floor(capCents / 3.2).toLocaleString()} lookups · 0 turns Google off (Wikidata only)
          </ThemedText>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three }}>
          {box({ value: value.minPeople, onChange: (v) => onChange({ ...value, minPeople: Math.max(1, Math.round(v)) }), label: 'Different people', prefix: 'Add when suggested to', suffix: 'people', width: 64 })}
          {box({ value: value.minTrips, onChange: (v) => onChange({ ...value, minTrips: Math.max(1, Math.round(v)) }), label: 'Real trips', prefix: 'or in', suffix: 'real trips', width: 64 })}
        </View>
      </View>

      <ErrorText message={error} />
      {data ? (
        <StatGrid>
          <Stat label="Google this month" value={dollars(spent)} note={`of ${dollars(data.capCents)} · ${data.googleMonth} lookups`} />
          <Stat label="Added this month" value={data.addedMonth} note={`${data.added} in all`} />
          <Stat label="Waiting" value={data.waiting} note={`${data.ready} popular enough`} />
          <Stat label="Not real places" value={data.rejected} note={`${data.hidden} hidden for no use`} />
        </StatGrid>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three }}>
        <Button label={running ? 'Running…' : 'Run now'} variant="secondary" onPress={runNow} disabled={running} />
        <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
          {last ? `Last run ${when(last.at)}: ${last.added} added, ${last.google_calls} Google lookups.${last.note ? ` ${last.note}` : ''}` : 'Runs every night at about 2 AM Pacific.'}
        </ThemedText>
      </View>
      <ErrorText message={runError} />
      {note ? (
        <ThemedText type="small" style={{ color: Accent }}>
          {note}
        </ThemedText>
      ) : null}

      {data?.exceptions.length ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Unclear matches ({data.exceptions.length})</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Google found something near there with a different name. Add uses Google’s name.
          </ThemedText>
          {data.exceptions.map((x, i) => (
            <ListRow key={x.id} last={i === data.exceptions.length - 1}>
              <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
                <ThemedText type="smallBold">
                  {x.name}
                  <ThemedText type="small" themeColor="textSecondary">
                    {`  ${x.location} · ${x.category}`}
                  </ThemedText>
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {x.note ?? ''} Suggested to {x.people}, in {x.trips} trip{x.trips === 1 ? '' : 's'}.
                </ThemedText>
              </View>
              <Action label={x.match ? `Add as “${x.match}”` : 'Add'} tone="accent" onPress={() => decide(x.id, true)} />
              <Action label="Not a place" onPress={() => decide(x.id, false)} />
            </ListRow>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
