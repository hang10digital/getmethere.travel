import { Image } from '@/components/image';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePlaceBusiness } from '@/lib/business';
import { useCoverIdeas } from '@/lib/cover-ideas';
import { isWholeItem, type ListItem } from '@/lib/lists';
import { pickAndUploadPhoto } from '@/lib/photos';
import { photoKey, uniquePhotos } from '@/lib/place-photos';
import { placePhotoChoices, usePlacePhotoFor, type FoundPhoto } from '@/lib/stored-place-photos';

import { EditSheet } from './admin-edit';
import { LineIcon } from './line-icon';
import { photoSubject } from './list-ui';
import { PlacePhoto } from './place-card';
import { ThemedText } from './themed-text';
import { Button, ErrorText, Row } from './ui';

/** A list item's name without the flag a country item starts with ("🇯🇵 Japan" → "Japan"). */
const plainName = (name: string) => name.replace(/^[\p{Regional_Indicator}\s]+/u, '').trim();

/**
 * The photo on one place of a list, as the list's author wants it: tap the photo in the list editor, then
 * pick one of the place's photos (the owner's, its Wikipedia, Commons and Flickr photos), upload your own,
 * or go back to Automatic (the photo the place shows everywhere else). The choice is the list item's own
 * photo_url, so it shows on the list, its cards and its collage, and is saved with the list.
 */
export function ListPhotoSheet({ item, onPick, onClose }: { item: ListItem; onPick: (url: string | undefined) => void; onClose: () => void }) {
  const whole = isWholeItem(item);
  const choices = useChoices(item, whole);
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = item.photoUrl ? photoKey(item.photoUrl) : '';
  // Photos that didn't load (a file since deleted, a host that said no) leave the grid instead of a blank tile.
  const [broken, setBroken] = useState<Set<string>>(() => new Set());
  // Your own photo (an upload, or one picked before that isn't among these) stays as the first choice.
  const shown = useMemo(() => {
    const mine = item.photoUrl && !choices.photos.some((p) => photoKey(p.url) === current) ? [{ url: item.photoUrl, credit: 'Your photo' }] : [];
    return uniquePhotos([...mine, ...choices.photos]).filter((p) => !broken.has(p.url));
  }, [choices.photos, item.photoUrl, current, broken]);

  const upload = async () => {
    setBusy(true);
    setError(null);
    try {
      const url = await pickAndUploadPhoto('lists');
      if (url) onPick(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <EditSheet kicker="LIST PHOTO" title={plainName(item.name)} note="Pick the photo this list shows for it, or upload your own. It changes this list only, and is kept when you save the list." onClose={onClose}>
      <View style={[styles.preview, { backgroundColor: theme.backgroundElement }]}>
        <PlacePhoto place={photoSubject(item)} id={item.placeKey} height={200} />
      </View>
      <Row style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Button label={busy ? 'Uploading…' : 'Upload your own'} variant="secondary" onPress={upload} disabled={busy} />
      </Row>
      <ErrorText message={error} />
      <View style={styles.grid}>
        <Tile label="Automatic" on={!item.photoUrl} onPress={() => onPick(undefined)}>
          <PlacePhoto place={{ ...photoSubject(item), photoUrl: choices.automatic }} id={`${item.placeKey}-auto`} height={TILE_H} />
        </Tile>
        {shown.map((p) => (
          <Tile key={p.url} label={p.credit === 'Your photo' ? 'Your photo' : undefined} hint={p.credit} on={photoKey(p.url) === current} onPress={() => onPick(p.url)}>
            <Image source={{ uri: p.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} onError={() => setBroken((b) => new Set(b).add(p.url))} />
          </Tile>
        ))}
        {choices.looking ? (
          <View style={[styles.tile, styles.looking, { backgroundColor: theme.backgroundElement }]}>
            <ActivityIndicator color={theme.textSecondary} />
          </View>
        ) : null}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {choices.looking
          ? `Finding photos of ${plainName(item.name)}…`
          : shown.length
            ? 'Automatic is the photo it shows everywhere else on the site.'
            : `No other photos of ${plainName(item.name)} found. Upload your own instead.`}
      </ThemedText>
      <Button label="Done" onPress={onClose} />
    </EditSheet>
  );
}

const TILE_H = 92;

function Tile({ on, label, hint, onPress, children }: { on: boolean; label?: string; hint?: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label ?? hint ?? 'Photo'}
      // @ts-expect-error title is a web-only prop that react-native-web passes to the DOM
      title={hint}
      style={[styles.tile, { borderColor: on ? Accent : 'transparent' }]}>
      {children}
      {label ? (
        <View style={styles.label}>
          <ThemedText type="small" style={styles.labelText}>
            {label}
          </ThemedText>
        </View>
      ) : null}
      {on ? (
        <View style={styles.tick}>
          <LineIcon name="check" color="#fff" size={14} />
        </View>
      ) : null}
    </Pressable>
  );
}

/**
 * The photos to choose from. A place: its owner's photos (claimed business pages), then free photos found
 * for it by name. A whole city or country: photos of it, as trip covers find them.
 */
function useChoices(item: ListItem, whole: boolean): { photos: FoundPhoto[]; automatic?: string; looking: boolean } {
  const subject = useMemo(() => (whole ? null : { ...photoSubject(item), photoUrl: undefined }), [item, whole]);
  // What the place shows everywhere else: what Automatic stands for.
  const automatic = usePlacePhotoFor(subject);
  const owner = usePlaceBusiness(whole ? null : item.placeKey).data;
  const covers = useCoverIdeas(whole ? plainName(item.name) : '');
  const [found, setFound] = useState<{ key: string; photos: FoundPhoto[] } | null>(null);
  const town = item.location?.split(',')[0].trim();
  useEffect(() => {
    if (whole) return;
    let live = true;
    void placePhotoChoices(item.name, town, item.category).then((photos) => live && setFound({ key: item.placeKey, photos }));
    return () => {
      live = false;
    };
  }, [whole, item.name, item.placeKey, town, item.category]);

  return useMemo(() => {
    if (whole) return { photos: covers.ideas, looking: covers.looking };
    const fromOwner = owner?.claimed && !owner.paused ? [owner.cover_photo, ...(owner.photos ?? [])].filter((u): u is string => !!u).map((url) => ({ url, credit: `${item.name} (owner)` })) : [];
    const free = found?.key === item.placeKey ? found.photos : [];
    const all = uniquePhotos([...fromOwner, ...(automatic ? [automatic] : []), ...free]).slice(0, 14);
    return { photos: all, automatic: automatic?.url, looking: found?.key !== item.placeKey };
  }, [whole, covers, owner, found, automatic, item.name, item.placeKey]);
}

const styles = StyleSheet.create({
  preview: { borderRadius: 14, overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: { width: '31.5%', height: TILE_H, borderRadius: 10, overflow: 'hidden', borderWidth: 3 },
  looking: { alignItems: 'center', justifyContent: 'center', borderWidth: 0 },
  label: { position: 'absolute', left: 4, bottom: 4, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  labelText: { color: '#fff', fontSize: 11, lineHeight: 15, fontWeight: '600' },
  tick: { position: 'absolute', right: 4, top: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
});

/**
 * The list's cover: the photo at the top of the list and first on its cards. Pick one of its places'
 * photos (as the list shows them), upload your own, or leave it on First place (the first place's photo).
 */
export function ListCoverSheet({
  items,
  cover,
  onPick,
  onClose,
}: {
  items: ListItem[];
  cover: string | undefined;
  onPick: (url: string | undefined) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = cover ? photoKey(cover) : '';
  const upload = async () => {
    setBusy(true);
    setError(null);
    try {
      const url = await pickAndUploadPhoto('lists');
      if (url) onPick(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  // An upload (ours, or kept in the browser in demo mode) gets its own tile; a place's photo is already in the grid.
  const ownCover = !!cover && (cover.startsWith('data:') || cover.includes('/storage/v1/object/public/trip-photos/'));
  return (
    <EditSheet kicker="LIST COVER" title="Cover photo" note="The big photo at the top of your list and the first one on its cards. Kept when you save the list." onClose={onClose}>
      <View style={[styles.preview, { backgroundColor: theme.backgroundElement }]}>
        {cover ? (
          <View style={{ height: 200 }}>
            <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          </View>
        ) : items[0] ? (
          <PlacePhoto place={photoSubject(items[0])} id={items[0].placeKey} height={200} />
        ) : (
          <View style={{ height: 200 }} />
        )}
      </View>
      <Row style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Button label={busy ? 'Uploading…' : 'Upload your own'} variant="secondary" onPress={upload} disabled={busy} />
      </Row>
      <ErrorText message={error} />
      <View style={styles.grid}>
        {items[0] ? (
          <Tile label="First place" on={!cover} onPress={() => onPick(undefined)}>
            <PlacePhoto place={photoSubject(items[0])} id={`${items[0].placeKey}-first`} height={TILE_H} />
          </Tile>
        ) : null}
        {ownCover ? (
          <Tile label="Your photo" on onPress={() => onPick(cover)}>
            <Image source={{ uri: cover }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          </Tile>
        ) : null}
        {/* The first place's photo is already the First place tile. */}
        {items.slice(1).map((i) => (
          <ItemCoverTile key={i.placeKey} item={i} current={current} onPick={onPick} />
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        To use another photo of a place, change that place&apos;s photo first, or upload your own here.
      </ThemedText>
      <Button label="Done" onPress={onClose} />
    </EditSheet>
  );
}

/** One place's photo as a cover choice (only when it has a real photo, not a stand-in). */
function ItemCoverTile({ item, current, onPick }: { item: ListItem; current: string; onPick: (url: string) => void }) {
  const found = usePlacePhotoFor(isWholeItem(item) ? null : photoSubject(item));
  const url = item.photoUrl ?? found?.url;
  if (!url) return null;
  return (
    <Tile hint={plainName(item.name)} on={photoKey(url) === current} onPress={() => onPick(url)}>
      <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
    </Tile>
  );
}
