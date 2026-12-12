import { Link } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadAllPlaces, savePlacePhoto, type PlaceListing } from '@/lib/api';
import { useStore } from '@/lib/store';
import { ensurePlacePhotos, findPlacePhoto } from '@/lib/stored-place-photos';

import { Photo, placeHref } from './place-card';
import { ThemedText } from './themed-text';
import { Button, Card, ErrorText } from './ui';

type Row = { key: string; place: PlaceListing };
type Run = { done: number; total: number; found: number; failed: string[]; error: string | null; running: boolean; rejected?: number; lastRejected?: string };

/**
 * Fills in photos for every hotel, sight and restaurant in public trips at once, so visitors don't wait
 * for each card to look its photo up. Runs in this browser (Wikipedia and Wikimedia Commons), stores
 * what it finds, and lists the places still without a photo so an admin can add one by hand.
 */
export function PlacePhotosTool() {
  const theme = useTheme();
  const [places, setPlaces] = useState<PlaceListing[]>([]);
  const { loading } = useLoad(async () => {
    // Load the saved photos too: nothing else on this page does, and the button waits for them.
    const [list] = await Promise.all([loadAllPlaces(), ensurePlacePhotos()]);
    setPlaces(list);
  }, 'places');
  const stored = useStore((s) => s.placePhotos);
  const ready = useStore((s) => s.placePhotosLoaded ?? false);
  const [run, setRun] = useState<Run | null>(null);
  const stop = useRef(false);

  // Every place once, keyed as the shared places table keys it.
  const rows = useMemo<Row[]>(() => places.map((p) => ({ key: p.key, place: p })), [places]);
  const missing = rows.filter((r) => !r.place.photoUrl && !stored?.[r.key]);
  const withPhoto = rows.length - missing.length;

  const start = async () => {
    await ensurePlacePhotos();
    stop.current = false;
    const todo = [...missing];
    const state: Run = { done: 0, total: todo.length, found: 0, failed: [], error: null, running: true };
    setRun({ ...state });
    // Three at a time, so Stop takes effect quickly and Wikipedia isn't flooded.
    const worker = async () => {
      for (let next = todo.shift(); next && !stop.current; next = todo.shift()) {
        const { key, place } = next;
        const town = place.location.split(',')[0].trim();
        const photo = await findPlacePhoto(place.title, town, place.category);
        if (photo && !stop.current) {
          try {
            await savePlacePhoto({ placeKey: key, name: place.title, category: place.category, subtype: place.subtype, location: town }, photo);
            state.found++;
          } catch (e) {
            const message = (e as Error).message;
            if (/^Run .*\.sql/.test(message)) {
              state.error = message;
              stop.current = true; // Saving is broken (SQL not run): no point carrying on.
            } else {
              // One photo the database won't take: skip it and keep going.
              state.failed.push(key);
              state.rejected = (state.rejected ?? 0) + 1;
              state.lastRejected = `${message} (${photo.url.slice(0, 80)})`;
            }
          }
        } else if (!photo) {
          state.failed.push(key);
        }
        state.done++;
        setRun({ ...state, failed: [...state.failed] });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setRun({ ...state, failed: [...state.failed], running: false });
  };

  const stillMissing = missing.slice(0, 60);

  return (
    <Card>
      <ThemedText type="smallBold">Place photos</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {loading && !rows.length
          ? 'Counting places…'
          : `${rows.length} hotels, sights and restaurants in public trips · ${withPhoto} have a photo · ${missing.length} don't yet.`}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Find photos looks each one up on Wikipedia and Wikimedia Commons (checking the photo is in the right town) and saves it for everyone.
        It can take a few minutes; keep this page open. Anything it can&apos;t find, open and use ✎ Edit photo.
      </ThemedText>
      {run ? (
        <View style={{ gap: 4 }}>
          <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}>
            <View style={[styles.fill, { width: `${run.total ? Math.round((run.done / run.total) * 100) : 100}%` }]} />
          </View>
          <ThemedText type="small">
            {run.running ? 'Looking… ' : 'Done. '}
            {run.done} of {run.total} checked · {run.found} {run.found === 1 ? "photo" : "photos"} saved · {run.failed.length} not found
            {run.rejected ? ` (${run.rejected} turned down by the database)` : ''}
          </ThemedText>
          {run.lastRejected && !run.running ? <ThemedText type="small">Last one turned down: {run.lastRejected}</ThemedText> : null}
        </View>
      ) : null}
      <ErrorText message={run?.error ?? null} />
      <View style={{ flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' }}>
        {run?.running ? (
          <Button label="Stop" variant="secondary" onPress={() => (stop.current = true)} />
        ) : (
          <Button label={missing.length ? `Find photos for ${missing.length} places` : 'All places have photos'} onPress={start} disabled={!missing.length || !ready} />
        )}
      </View>
      {stillMissing.length > 0 && !run?.running ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary">
            {run ? 'Still without a photo' : 'Without a photo'}
            {missing.length > stillMissing.length ? ` (first ${stillMissing.length})` : ''}:
          </ThemedText>
          <View style={styles.grid}>
            {stillMissing.map(({ key, place }) => (
              <Link key={key} href={placeHref({ cityKey: key.split('/')[0], key: key.split('/').slice(1).join('/') })} style={styles.item}>
                <View style={styles.itemInner}>
                  <View style={styles.thumb}>
                    <Photo id={key} url={undefined} icon="📷" height={40} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="small" numberOfLines={1}>
                      {place.title}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
                      {place.location}
                    </ThemedText>
                  </View>
                </View>
              </Link>
            ))}
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: '#0E9F8B' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  item: { flexBasis: 240, flexGrow: 1 },
  itemInner: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  thumb: { width: 40 },
});
