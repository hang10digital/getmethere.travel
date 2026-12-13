import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AREA_TAGS, areaContentKey, type AreaEdit, type AreaTag, type CityArea } from '@/lib/areas';
import { AREA_SEEDS } from '@/lib/areas-data';
import { areaHeartKey, type Heartable } from '@/lib/hearts';
import { HeartButton, useThingStats } from './heart-button';
import { CardStats, type CardNumbers } from './card-stats';
import { citySlug, slug } from '@/lib/discover';
import { deleteContentVote, loadContentVotes, voteContent, type ContentVote } from '@/lib/api';
import { selectCurrentUser, useStore } from '@/lib/store';
import { contentEdits, resetContent, saveContent } from '@/lib/site-content';

import { EditSheet, PhotoField } from './admin-edit';
import { Photo, THING_PHOTO } from './place-card';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Field, Row } from './ui';
import { usePlacePhotoFor } from '@/lib/stored-place-photos';
import { useStockPhoto } from '@/lib/stock-photos';

export const areaHref = (a: Pick<CityArea, 'cityKey' | 'key'>) => `/places/${citySlug(a.cityKey)}/areas/${a.key}` as const;
export const areasHref = (cityKey: string) => `/places/${citySlug(cityKey)}/areas` as const;

/** What a heart on a neighbourhood keeps (key "<city key>|<area slug>"). */
export const areaHeart = (a: Pick<CityArea, 'cityKey' | 'key' | 'name' | 'photoUrl'>, cityName: string): Heartable => ({
  kind: 'area',
  key: areaHeartKey(a.cityKey, a.key),
  name: a.name,
  location: cityName,
  photoUrl: a.photoUrl,
});

/** The name to look a photo up by: "Downtown & Gaslamp" is better found as "Gaslamp Quarter". */
const photoName = (a: CityArea) => (a.name.includes('&') ? (a.aliases[0] ?? a.name.split('&')[0].trim()) : a.name);

/**
 * An area's photo: an admin's, else a free one found for its name in the city (Wikipedia, Commons,
 * Flickr), else a stock photo of the neighbourhood (Unsplash, Pexels). All stored or free to show.
 */
export function AreaPhoto({ area, cityName, height, credit }: { area: CityArea; cityName: string; height: number; credit?: boolean }) {
  const found = usePlacePhotoFor(area.photoUrl ? null : { title: photoName(area), location: cityName, category: 'activity', subtype: 'tour' });
  const [settled, setSettled] = useState(false);
  // Give the free search a moment before asking for a stock photo, so a found photo isn't swapped in late.
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 2500);
    return () => clearTimeout(t);
  }, []);
  const stock = useStockPhoto(`${photoName(area)} ${cityName}`, !!area.photoUrl || !!found || !settled);
  const photo = <Photo id={area.key} url={area.photoUrl ?? found?.url ?? stock?.url} icon="🏘️" height={height} />;
  const shown = area.photoUrl ? null : (found ?? stock);
  if (!credit || !shown?.credit) return photo;
  // The area's own page credits the photographer (Unsplash and Pexels ask for it, as do free licences).
  return (
    <View style={{ gap: 4 }}>
      {photo}
      <Pressable onPress={() => shown.link && Linking.openURL(shown.link)} disabled={!shown.link} accessibilityRole="link">
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          Photo: {shown.credit}
        </ThemedText>
      </Pressable>
    </View>
  );
}

/** Quiet tag chips: "Beach · Nightlife · Lively". */
export function AreaTags({ tags, max = 4 }: { tags: AreaTag[]; max?: number }) {
  const theme = useTheme();
  if (!tags.length) return null;
  return (
    <View style={styles.tags}>
      {tags.slice(0, max).map((t) => (
        <View key={t} style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" style={{ fontSize: 12, lineHeight: 16 }}>
            {t}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

/** What an area is like in one line, for areas with no summary: from what travellers did there. */
export function areaFallbackLine(a: CityArea): string {
  const ideas = a.ideas?.ideas.slice(0, 3).map((i) => i.title.toLowerCase()) ?? [];
  const places = a.places.slice(0, 2).map((p) => p.title);
  const parts = [ideas.length ? `Travellers go for ${ideas.join(', ')}` : '', places.length ? `${ideas.length ? 'at places like' : 'Places like'} ${places.join(' and ')}` : ''];
  return parts.filter(Boolean).join(' ') || `Named in ${a.trips.length} ${a.trips.length === 1 ? 'trip' : 'trips'}`;
}

/**
 * A neighbourhood's numbers, the same as a thing to do's: how travellers voted, saves, and trips that
 * name it (from the trips we can see, or the database's count if higher).
 */
export function useAreaNumbers(area: Pick<CityArea, 'cityKey' | 'key' | 'trips'>): CardNumbers {
  const stats = useThingStats('area', areaHeartKey(area.cityKey, area.key));
  return { ups: stats?.ups ?? 0, downs: stats?.downs ?? 0, hearts: stats?.hearts ?? 0, trips: Math.max(area.trips.length, stats?.trips ?? 0) };
}

/** A neighbourhood as a card: photo with its name, its numbers, a short summary and what it's good for. */
export function NeighbourhoodCard({ area, cityName, full }: { area: CityArea; cityName: string; full?: boolean }) {
  const numbers = useAreaNumbers(area);
  return (
    <Link href={areaHref(area)} asChild>
      <Pressable style={styles.card}>
        <View>
          <AreaPhoto area={area} cityName={cityName} height={THING_PHOTO} />
          <View style={styles.overlay}>
            <ThemedText style={styles.name} numberOfLines={2}>
              {area.name}
            </ThemedText>
          </View>
          <HeartButton thing={areaHeart(area, cityName)} />
        </View>
        <CardStats stats={numbers} />
        <ThemedText type="small" numberOfLines={full ? undefined : 3}>
          {area.blurb ?? areaFallbackLine(area)}
        </ThemedText>
        <AreaTags tags={area.tags} max={full ? 6 : 3} />
      </Pressable>
    </Link>
  );
}

/**
 * Votes and comments on a neighbourhood (content_votes, content-votes.sql), the same as on a place:
 * one up or down vote per person, tap again to take it back, and one optional comment.
 */
export function useAreaVotes(area: Pick<CityArea, 'cityKey' | 'key'> | undefined) {
  const user = useStore(selectCurrentUser);
  const key = area ? areaHeartKey(area.cityKey, area.key) : '';
  const [votes, setVotes] = useState<ContentVote[]>([]);
  useEffect(() => {
    if (!key) return;
    let live = true;
    loadContentVotes('area', key).then((v) => live && setVotes(v));
    return () => {
      live = false;
    };
  }, [key]);
  const mine = user ? votes.find((v) => v.userId === user.id) : undefined;
  const save = async (vote: 1 | -1 | null, note: string) => {
    const row = await voteContent('area', key, vote, note);
    setVotes((vs) => [row, ...vs.filter((v) => v.userId !== row.userId)]);
  };
  const remove = async () => {
    await deleteContentVote('area', key);
    setVotes((vs) => vs.filter((v) => v.userId !== user?.id));
  };
  return { votes, mine, save, remove, signedIn: !!user };
}

/**
 * Admin: change an area's name, summary, tags, other names and photo, hide it, or add a new area
 * (`area` null). Saved in site_content (kind 'area'), so it shows for everyone at once.
 */
export function AreaEditor({ area, cityKey, onClose }: { area: CityArea | null; cityKey: string; onClose: () => void }) {
  const theme = useTheme();
  const [name, setName] = useState(area?.name ?? '');
  const [blurb, setBlurb] = useState(area?.blurb ?? '');
  const [tags, setTags] = useState<AreaTag[]>(area?.tags ?? []);
  const [aliases, setAliases] = useState((area?.aliases ?? []).join(', '));
  const [photo, setPhoto] = useState(area?.photoUrl ?? '');
  const [hidden, setHidden] = useState(area?.hidden ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const key = area?.key ?? slug(name);
  const contentKey = areaContentKey(cityKey, key);
  const seed = (AREA_SEEDS[cityKey] ?? []).find((s) => slug(s.name) === key);
  const hasEdits = !!contentEdits('area')[contentKey];

  const toggle = (t: AreaTag) => setTags((xs) => (xs.includes(t) ? xs.filter((x) => x !== t) : [...xs, t]));
  const save = async () => {
    if (!name.trim()) return setError('Give the area a name.');
    if (photo && !/^(https:\/\/|data:image\/)/.test(photo)) return setError('Photo links must start with https://');
    setBusy(true);
    setError(null);
    // Only what differs from the built-in area (or everything, for a new one).
    const list = aliases.split(',').map((s) => s.trim()).filter(Boolean);
    const data: AreaEdit = {};
    if (!area) data.added = true;
    if (!area || name.trim() !== (seed?.name ?? area.name)) data.name = name.trim();
    if (blurb.trim() !== (seed?.blurb ?? '')) data.blurb = blurb.trim();
    if (JSON.stringify(tags) !== JSON.stringify(seed?.tags ?? [])) data.tags = tags;
    if (JSON.stringify(list) !== JSON.stringify(seed?.aliases ?? [])) data.aliases = list;
    if (photo) data.photoUrl = photo;
    if (hidden) data.hidden = true;
    try {
      if (!Object.keys(data).length) await resetContent('area', contentKey, `Area ${name}`);
      else await saveContent('area', contentKey, data, `Area ${name}`);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const reset = async () => {
    setBusy(true);
    try {
      await resetContent('area', contentKey, `Area ${name}`);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <EditSheet
      title={area ? `Edit ${area.name}` : 'Add a neighbourhood'}
      note="Shows on the city page and the area's own page, for everyone."
      onClose={onClose}>
      <Field label="Name" value={name} onChangeText={setName} placeholder="e.g. Pacific Beach" editable={!area || area.curated} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Summary</ThemedText>
        <TextInput
          value={blurb}
          onChangeText={setBlurb}
          multiline
          maxLength={600}
          placeholder="What it's like and who it suits, in a sentence or two."
          placeholderTextColor={theme.textSecondary}
          style={[styles.textarea, { color: theme.text, borderColor: theme.backgroundSelected }]}
        />
      </View>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Good for</ThemedText>
        <Row style={{ flexWrap: 'wrap' }}>
          {AREA_TAGS.map((t) => (
            <Chip key={t} label={t} selected={tags.includes(t)} onPress={() => toggle(t)} />
          ))}
        </Row>
      </View>
      <Field
        label="Other names, comma separated"
        value={aliases}
        onChangeText={setAliases}
        placeholder="e.g. PB, Crystal Pier"
        autoCapitalize="none"
      />
      <ThemedText type="small" themeColor="textSecondary">
        Places whose plan, name or map address uses any of these names are shown in this area.
      </ThemedText>
      <PhotoField url={photo} onChange={setPhoto} folder="areas" />
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip label="Shown" selected={!hidden} onPress={() => setHidden(false)} />
        <Chip label="Hidden" selected={hidden} onPress={() => setHidden(true)} />
      </Row>
      <ErrorText message={error} />
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
        {hasEdits ? (
          <Pressable onPress={reset} hitSlop={6} disabled={busy}>
            <ThemedText type="small" themeColor="textSecondary">
              {area && !area.curated ? 'Remove changes' : seed ? 'Back to the built-in version' : 'Delete this area'}
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
    </EditSheet>
  );
}

/** "See all neighbourhoods" for a city with any. */
export function AreasLink({ cityKey, count }: { cityKey: string; count: number }) {
  return (
    <Link href={areasHref(cityKey)}>
      <ThemedText type="smallBold">All {count} neighbourhoods →</ThemedText>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { gap: 6 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.three, gap: 2 },
  name: { color: '#ffffff', fontSize: 20, lineHeight: 25, fontWeight: '800' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  textarea: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 100, fontSize: 15, textAlignVertical: 'top' },
});
