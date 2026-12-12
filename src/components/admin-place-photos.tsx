import { Link } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadAllPlaces, savePlacePhoto, type PlaceListing } from '@/lib/api';
import { useStore } from '@/lib/store';
import { canUpgrade, ensurePlacePhotos, findPlacePhoto, ownWikiPhoto } from '@/lib/stored-place-photos';

import { Photo, placeHref } from './place-card';
import { ThemedText } from './themed-text';
import { Button, Card, ErrorText } from './ui';

type Row = { key: string; place: PlaceListing };
type Saved = { key: string; title: string; location: string; url: string; credit?: string; was?: string };
type Run = { done: number; total: number; found: number; saved: Saved[]; failed: string[]; error: string | null; running: boolean; rejected?: number; lastRejected?: string };

/**
 * Fills in photos for every hotel, sight and restaurant in public trips at once, so visitors don't wait
 * for each card to look its photo up. Runs in this browser (Wikipedia, Wikimedia Commons, then Creative
 * Commons photos on Flickr through Openverse), stores what it finds so no page pays Google for a photo,
 * shows what it saved to check by eye, and lists the places still without one to add by hand.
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
  // Places with a Commons or Flickr photo the site found itself (or another article's Wikipedia photo),
  // which their own Wikipedia article's lead photo should replace. Admin picks are never touched.
  const upgradable = rows.filter((r) => !r.place.photoUrl && canUpgrade(stored?.[r.key], r.place.title, r.place.location.split(',')[0].trim()));

  const start = async (mode: 'missing' | 'upgrade' = 'missing') => {
    await ensurePlacePhotos();
    stop.current = false;
    const upgrade = mode === 'upgrade';
    const todo = [...(upgrade ? upgradable : missing)];
    const state: Run = { done: 0, total: todo.length, found: 0, saved: [], failed: [], error: null, running: true };
    setRun({ ...state });
    // Three at a time, so Stop takes effect quickly and Wikipedia isn't flooded.
    const worker = async () => {
      for (let next = todo.shift(); next && !stop.current; next = todo.shift()) {
        const { key, place } = next;
        const town = place.location.split(',')[0].trim();
        const was = stored?.[key]?.url;
        const photo = upgrade ? await ownWikiPhoto(place.title, town, place.category, true) : await findPlacePhoto(place.title, town, place.category);
        if (photo && !stop.current && (!upgrade || photo.url !== was)) {
          try {
            await savePlacePhoto({ placeKey: key, name: place.title, category: place.category, subtype: place.subtype, location: town }, photo, { upgrade });
            state.found++;
            state.saved.push({ key, title: place.title, location: place.location, url: photo.url, credit: photo.credit, was: upgrade ? was : undefined });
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
        setRun({ ...state, failed: [...state.failed], saved: [...state.saved] });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setRun({ ...state, failed: [...state.failed], saved: [...state.saved], running: false });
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
        Find photos looks each one up on Wikipedia, Wikimedia Commons, then free-licence Flickr photos (Openverse), checks the name and town,
        and saves it with its photographer credit for everyone. Saved photos cost nothing per view, unlike Google&apos;s. It can take a while;
        keep this page open. Openverse allows about 1,000 searches a day per browser, so a big run may need finishing the next day.
        Check the photos it saved below; for a wrong one, or anything it can&apos;t find, open the place and use ✎ Edit photo.
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Use Wikipedia photos swaps in the lead photo of each place&apos;s own Wikipedia article (Balboa Park&apos;s, say) wherever the
        stored photo came from Commons or Flickr, or from a different article. Photos you picked or approved are never replaced.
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
          <>
            <Button label={missing.length ? `Find photos for ${missing.length} places` : 'All places have photos'} onPress={() => start('missing')} disabled={!missing.length || !ready} />
            {upgradable.length ? (
              <Button label={`Use Wikipedia photos for ${upgradable.length} places`} variant="secondary" onPress={() => start('upgrade')} disabled={!ready} />
            ) : null}
          </>
        )}
      </View>
      {run?.saved.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary">
            Saved this run{run.saved.length > 60 ? ' (last 60)' : ''}. Tap one that looks wrong to change it:
          </ThemedText>
          <View style={styles.grid}>
            {run.saved.slice(-60).map((p) => (
              <Link key={p.key} href={placeHref({ cityKey: p.key.split('/')[0], key: p.key.split('/').slice(1).join('/') })} style={styles.found}>
                <View style={{ gap: 4 }}>
                  <Photo id={p.key} url={p.url} icon="📷" height={110} />
                  {p.was ? (
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <View style={{ width: 48, opacity: 0.7 }}>
                        <Photo id={`${p.key}#was`} url={p.was} icon="📷" height={32} />
                      </View>
                      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                        was this
                      </ThemedText>
                    </View>
                  ) : null}
                  <ThemedText type="small" numberOfLines={1}>
                    {p.title}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ fontSize: 12 }}>
                    {[p.location, p.credit].filter(Boolean).join(' · ')}
                  </ThemedText>
                </View>
              </Link>
            ))}
          </View>
        </View>
      ) : null}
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
  found: { flexBasis: 180, flexGrow: 0, width: 180 },
});
