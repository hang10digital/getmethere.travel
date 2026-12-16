import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { exploreIndexStatus, rebuildExploreIndex, type ExploreIndexStatus } from '@/lib/api';

import { ThemedText } from './themed-text';
import { Button, Card, ErrorText } from './ui';

/**
 * Explore's search index (explore_index.sql): how much of it is built, and a button that builds what's
 * missing or out of date on the server (api/explore-index.ts). A scheduled job does the same every few
 * minutes when there is work, and planners' changes keep their own trips up to date.
 */
export function ExploreIndexTool() {
  const theme = useTheme();
  const [status, setStatus] = useState<ExploreIndexStatus | null | undefined>(undefined);
  const [refresh, setRefresh] = useState(0);
  const { error: loadError } = useLoad(async () => setStatus(await exploreIndexStatus()), String(refresh));
  const [run, setRun] = useState<{ done: number; total: number; running: boolean; error: string | null } | null>(null);
  const stop = useRef(false);

  const todo = status ? status.trips - status.indexed + status.stale + status.outdated : 0;

  const start = async () => {
    stop.current = false;
    const state = { done: 0, total: todo, running: true, error: null as string | null };
    setRun({ ...state });
    try {
      await rebuildExploreIndex(
        (done) => setRun({ ...state, done }),
        () => stop.current,
      );
    } catch (e) {
      state.error = (e as Error).message;
    }
    setRun((r) => ({ ...(r ?? state), running: false, error: state.error }));
    setRefresh((n) => n + 1);
  };

  return (
    <Card>
      <ThemedText type="smallBold">Explore index</ThemedText>
      {status === null ? (
        <ThemedText type="small" themeColor="textSecondary">
          Not set up yet: run explore_index.sql in the Supabase SQL Editor, then come back here. Until then Explore loads every public trip, as before.
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {status === undefined
            ? 'Checking…'
            : `${status.indexed} of ${status.trips} trips indexed · ${status.stale} changed since · ${status.outdated} built by older code.`}{' '}
          Explore, Cities and Home search this index, a page at a time. Planners keep their own trips up to date as they edit, and
          the server builds the rest every few minutes by itself; this button just does it now.
        </ThemedText>
      )}
      {run ? (
        <View style={{ gap: 4 }}>
          <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
            <View style={[styles.fill, { width: `${run.total ? Math.min(100, Math.round((run.done / run.total) * 100)) : 100}%` }]} />
          </View>
          <ThemedText type="small">
            {run.running ? 'Building… ' : 'Done. '}
            {run.done} of {run.total} trips
          </ThemedText>
        </View>
      ) : null}
      <ErrorText message={run?.error ?? loadError} />
      {status ? (
        <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
          {run?.running ? (
            <Button label="Stop" variant="secondary" onPress={() => (stop.current = true)} />
          ) : (
            <Button label={todo ? `Build ${todo} trips` : 'Up to date'} onPress={start} disabled={!todo} />
          )}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#0E9F8B' },
});
