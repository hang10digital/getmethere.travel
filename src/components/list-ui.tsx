import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { citySlug, type Place } from '@/lib/discover';
import {
  addToList,
  listHref,
  loadCityLists,
  loadListsWithPlace,
  loadUserLists,
  useLists,
  type ListItem,
  type TravelList,
} from '@/lib/lists';
import type { Heartable } from '@/lib/hearts';
import { selectCurrentUser, selectUser, useStore } from '@/lib/store';
import { askToJoin } from '@/lib/join-prompt';

import { CardStats } from './card-stats';
import { Photo, PlacePhoto, placeHeart } from './place-card';
import { LookLink } from './look-group';
import { AddToTripButton } from './save-to-trip';
import { ThemedText } from './themed-text';
import { Button, Grid } from './ui';

/** A list's place as something PlacePhoto can find a photo for. */
export const photoSubject = (i: ListItem) => ({
  title: i.name,
  location: i.location,
  category: i.category ?? 'activity',
  subtype: i.subtype ?? 'other',
  photoUrl: i.photoUrl,
});

/** A place on a city page as a list item. */
export const placeAsItem = (p: Place): ListItem => {
  const h = placeHeart(p);
  return { placeKey: h.key, name: p.title, category: p.category, subtype: p.subtype, location: h.location, photoUrl: p.photoUrl };
};

/** Where "Make a list" goes, optionally starting with one place on it. */
export function newListHref(cityKey?: string, first?: ListItem) {
  return {
    pathname: '/lists/[id]' as const,
    params: {
      id: 'new',
      ...(cityKey ? { city: citySlug(cityKey) } : {}),
      ...(first ? { add: first.placeKey, name: first.name, cat: first.category ?? '', sub: first.subtype ?? '', where: first.location ?? '' } : {}),
    },
  };
}

/** What a heart on a list keeps: its title, city and cover (else its first photo). */
export const listHeart = (list: TravelList, cityName?: string): Heartable => ({
  kind: 'list',
  key: list.id,
  name: list.title,
  location: cityName ?? (list.cityKey ? titleCase(list.cityKey) : ''),
  photoUrl: list.coverUrl ?? list.items.find((i) => i.photoUrl?.startsWith('https://'))?.photoUrl,
});

/**
 * The photos at the top of a list: its cover first when the author picked one, then its places (minus
 * the one whose photo is the cover, so no picture shows twice).
 */
export function listPhotos(list: TravelList, n: number): ({ cover: string } | { item: ListItem })[] {
  const items = list.items.filter((i) => !list.coverUrl || i.photoUrl !== list.coverUrl);
  return [...(list.coverUrl ? [{ cover: list.coverUrl }] : []), ...items.map((item) => ({ item }))].slice(0, n);
}
const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** A list as a card: a strip of its first photos, its title, whose it is and how many places. */
export function ListCard({ list, showOwner = true, showCity }: { list: TravelList; showOwner?: boolean; /** Name its city, for pages with lists from everywhere. */ showCity?: boolean }) {
  const theme = useTheme();
  const owner = useStore(selectUser(list.ownerId), list.ownerId);
  const first = listPhotos(list, 3);
  return (
    <LookLink
      href={listHref(list.id)}
      look={list.visibility === 'public' ? { kind: 'list', id: list.id, title: list.title, cityKey: list.cityKey, places: list.items.length, saves: 0, intro: list.intro || undefined, ranked: list.ranked, ...(list.coverUrl ? { photo: list.coverUrl } : {}) } : null}>
      <Pressable style={StyleSheet.flatten([styles.card, { borderColor: theme.backgroundSelected }])}>
        <View style={styles.strip}>
          {first.length ? (
            first.map((p) =>
              'cover' in p ? (
                <View key="cover" style={{ flex: 1 }}>
                  <Photo id={`${list.id}-cover`} url={p.cover} icon="📝" height={130} alt={list.title} />
                </View>
              ) : (
                <View key={p.item.placeKey} style={{ flex: 1 }}>
                  <PlacePhoto place={photoSubject(p.item)} id={p.item.placeKey} height={130} />
                </View>
              ),
            )
          ) : (
            <View style={[styles.empty, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={{ fontSize: 28, lineHeight: 34 }}>📝</ThemedText>
            </View>
          )}
          {list.items.length ? <AddToTripButton thing={listHeart(list)} /> : null}
        </View>
        <View style={{ gap: 2, padding: Spacing.three }}>
          <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }} numberOfLines={2}>
            {list.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {[showOwner && owner ? `By ${owner.name.split(' ')[0]}` : '', showCity && list.cityKey ? titleCase(list.cityKey) : '', list.visibility === 'private' ? 'Only you' : '']
              .filter(Boolean)
              .join(' · ')}
          </ThemedText>
          {list.intro ? (
            <ThemedText type="small" numberOfLines={2}>
              {list.intro}
            </ThemedText>
          ) : (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {list.items.map((i) => i.name).join(' · ')}
            </ThemedText>
          )}
          <View style={{ marginTop: Spacing.one }}>
            <CardStats stats={undefined} places={list.items.length} save={list.visibility === 'public' ? listHeart(list) : undefined} />
          </View>
        </View>
      </Pressable>
    </LookLink>
  );
}

/** A city's lists, with yours first. */
export function useCityLists(cityKey: string | undefined) {
  const me = useStore(selectCurrentUser)?.id;
  const res = useLists(
    () => (cityKey ? loadCityLists(cityKey, me) : Promise.resolve()),
    cityKey ? `${cityKey}|${me ?? ''}` : '',
    (l) => l.cityKey === cityKey && (l.visibility === 'public' || l.ownerId === me),
  );
  return { ...res, lists: [...res.lists].sort((a, b) => Number(b.ownerId === me) - Number(a.ownerId === me)) };
}

export function useUserLists(userId: string | undefined) {
  const me = useStore(selectCurrentUser)?.id;
  return useLists(
    () => (userId ? loadUserLists(userId, me) : Promise.resolve()),
    userId ? `${userId}|${me ?? ''}` : '',
    (l) => l.ownerId === userId && (l.visibility === 'public' || l.ownerId === me),
  );
}

export function useListsWithPlace(placeKey: string | undefined) {
  const me = useStore(selectCurrentUser)?.id;
  return useLists(
    () => (placeKey ? loadListsWithPlace(placeKey, me) : Promise.resolve()),
    placeKey ? `${placeKey}|${me ?? ''}` : '',
    (l) => (l.visibility === 'public' || l.ownerId === me) && l.items.some((i) => i.placeKey === placeKey),
  );
}

/**
 * "+ Add to a list": pick one of your lists in the place's city, or start a new one with the place on
 * it. Quiet like Add to trip.
 */
export function AddToList({ item, cityKey, quiet, pill }: { item: ListItem; cityKey: string; quiet?: boolean; /** A bordered button filling its row (a place page's action card). */ pill?: boolean }) {
  const theme = useTheme();
  const user = useStore(selectCurrentUser);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<TravelList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { lists } = useLists(
    () => (open && user ? loadUserLists(user.id, user.id) : Promise.resolve()),
    open && user ? user.id : '',
    (l) => l.ownerId === user?.id && l.cityKey === cityKey,
  );

  if (saved) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Added to{' '}
        <Link href={listHref(saved.id)}>
          <ThemedText type="small" style={{ color: Accent }}>
            {saved.title}
          </ThemedText>
        </Link>
      </ThemedText>
    );
  }

  const add = async (l: TravelList) => {
    setBusy(l.id);
    setError(null);
    try {
      await addToList(l.id, item);
      setSaved(l);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ gap: Spacing.two }}>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={() => (user ? setOpen(!open) : askToJoin({ reason: 'save' }))}
        style={pill ? ({ pressed }) => [styles.pill, { borderColor: theme.backgroundSelected }, pressed && { opacity: 0.7 }] : { alignSelf: 'flex-start' }}>
        <ThemedText type={quiet ? 'small' : 'smallBold'} themeColor={quiet ? 'textSecondary' : undefined} style={quiet ? undefined : { color: Accent }}>
          {open ? 'Cancel' : '+ Add to a list'}
        </ThemedText>
      </Pressable>
      {open && (
        <View style={{ gap: Spacing.one }}>
          {lists.map((l) => {
            const already = l.items.some((i) => i.placeKey === item.placeKey);
            return (
              <Pressable key={l.id} disabled={already || !!busy} onPress={() => add(l)} style={styles.option} accessibilityRole="button">
                <ThemedText type="small" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {l.title}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {already ? 'Already on it' : busy === l.id ? 'Adding…' : 'Add'}
                </ThemedText>
              </Pressable>
            );
          })}
          <Link href={newListHref(cityKey, item)} asChild>
            <Pressable style={styles.option} accessibilityRole="button">
              <ThemedText type="small" style={{ color: Accent }}>
                ＋ New list
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {lists.length ? '' : 'Start one with this place'}
              </ThemedText>
            </Pressable>
          </Link>
        </View>
      )}
      {error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** "In 3 lists: Best tacos in PB, …" for a place page. Nothing when no list has it. */
export function InLists({ placeKey }: { placeKey: string }) {
  const { lists } = useListsWithPlace(placeKey);
  const [all, setAll] = useState(false);
  if (!lists.length) return null;
  const shown = all ? lists : lists.slice(0, 3);
  return (
    <ThemedText type="small" themeColor="textSecondary">
      In {lists.length} {lists.length === 1 ? 'list' : 'lists'}:{' '}
      {shown.map((l, n) => (
        <ThemedText key={l.id} type="small">
          {n > 0 ? ', ' : ''}
          <Link href={listHref(l.id)}>
            <ThemedText type="small" style={{ color: Accent }}>
              {l.title}
            </ThemedText>
          </Link>
        </ThemedText>
      ))}
      {lists.length > 3 ? (
        <ThemedText type="small" style={{ color: Accent }} onPress={() => setAll(!all)} accessibilityRole="button">
          {all ? ' Show fewer' : ` +${lists.length - 3} more`}
        </ThemedText>
      ) : null}
    </ThemedText>
  );
}

/**
 * "Lists with this place", for the bottom of a place page beside "Trips that include it": public lists
 * (and your own) that have it, as cards. Nothing when there are none.
 */
export function ListsWithPlace({ placeKey, titleStyle, noun = 'place' }: { placeKey: string; titleStyle?: object; noun?: string }) {
  const { lists } = useListsWithPlace(placeKey);
  const [all, setAll] = useState(false);
  if (!lists.length) return null;
  const shown = all ? lists : lists.slice(0, 6);
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="subtitle" style={titleStyle}>
        Lists with this {noun}{lists.length > 1 ? ` (${lists.length})` : ''}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Travellers&apos; own picks that include it, with why they chose it.
      </ThemedText>
      <Grid minWidth={260} max={3}>
        {shown.map((l) => (
          <ListCard key={l.id} list={l} />
        ))}
      </Grid>
      {lists.length > 6 ? (
        <Button
          variant="secondary"
          label={all ? 'Show fewer' : `Show all ${lists.length} lists`}
          onPress={() => setAll(!all)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  strip: { flexDirection: 'row', height: 130, gap: 2, overflow: 'hidden' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pill: { borderWidth: 1, borderRadius: 999, paddingVertical: 9, paddingHorizontal: Spacing.three, alignItems: 'center' },
  option: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three, paddingVertical: Spacing.two },
});
