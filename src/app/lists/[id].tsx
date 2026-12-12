import { Link, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { SearchBox } from '@/components/explore-ui';
import { HeartButton } from '@/components/heart-button';
import { placeAsItem } from '@/components/list-ui';
import { PlacePhoto } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { ThemedText } from '@/components/themed-text';
import { Button, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { cityKeyFromParam, citySlug, placeMatches, type City } from '@/lib/discover';
import { subtypeOf } from '@/lib/item-types';
import {
  createList,
  deleteList,
  loadList,
  MAX_LIST_ITEMS,
  placesCount,
  updateList,
  useLists,
  type ListDraft,
  type ListItem,
  type TravelList,
} from '@/lib/lists';
import { selectCurrentUser, selectMyHearts, selectUser, useStore } from '@/lib/store';
import type { Category } from '@/lib/types';

type Params = { id: string; city?: string; add?: string; name?: string; cat?: string; sub?: string; where?: string };

/**
 * A list ("Top 10 breakfast spots in San Diego"): its intro, then its places in order, each with the
 * author's note. The author edits it in place; /lists/new?city=… starts one.
 */
export default function ListScreen() {
  const p = useLocalSearchParams<Params>();
  const isNew = p.id === 'new';
  const user = useStore(selectCurrentUser);
  const { lists, loading, error } = useLists(() => (isNew ? Promise.resolve() : loadList(p.id)), isNew ? '' : p.id, (l) => l.id === p.id);
  const list = lists[0];
  const [editing, setEditing] = useState(isNew);

  // The city: from the list, or from the link that started a new one.
  const { cities } = useCityTrips(list ? citySlug(list.cityKey) : p.city);
  const cityKey = list?.cityKey ?? cityKeyFromParam(p.city, cities);
  const city = cities.find((c) => c.key === cityKey);
  const cityName = city?.name ?? titleCase(cityKey ?? '');

  if (isNew && !user) {
    return (
      <Screen>
        <ThemedText type="subtitle">Make a list</ThemedText>
        <ThemedText themeColor="textSecondary">
          <Link href="/sign-in">
            <ThemedText style={{ color: Accent }}>Sign in</ThemedText>
          </Link>{' '}
          to make lists of your favourite places.
        </ThemedText>
      </Screen>
    );
  }
  if (!isNew && !list) {
    return (
      <Screen>
        <ErrorText message={error} />
        {!loading && (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="subtitle">List not found</ThemedText>
            <ThemedText themeColor="textSecondary">It may be private, or it was deleted.</ThemedText>
          </View>
        )}
      </Screen>
    );
  }

  const first: ListItem | undefined =
    isNew && p.add && p.name
      ? { placeKey: p.add, name: p.name, category: (p.cat || undefined) as Category | undefined, subtype: p.sub || undefined, location: p.where || undefined }
      : undefined;

  return (
    <Screen>
      {cityKey ? (
        <Link href={`/places/${citySlug(cityKey)}`}>
          <ThemedText type="small" themeColor="textSecondary">
            ← {cityName}
          </ThemedText>
        </Link>
      ) : null}
      {editing && user ? (
        <ListEditor
          list={list}
          cityKey={cityKey}
          cityName={cityName}
          city={city}
          first={first}
          ownerId={user.id}
          onDone={(id) => {
            setEditing(false);
            if (isNew && id) router.replace(`/lists/${id}`);
            if (!id) router.replace(cityKey ? `/places/${citySlug(cityKey)}` : '/');
          }}
        />
      ) : list ? (
        <ListView list={list} cityName={cityName} mine={user?.id === list.ownerId} onEdit={() => setEditing(true)} />
      ) : null}
    </Screen>
  );
}

const titleCase = (s: string) => s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());

/** A list item's place page. */
function itemHref(i: ListItem) {
  const [cityKey, key] = [i.placeKey.slice(0, i.placeKey.indexOf('/')), i.placeKey.slice(i.placeKey.indexOf('/') + 1)];
  return {
    pathname: '/places/[city]/[place]' as const,
    params: { city: citySlug(cityKey), place: key, name: i.name, ...(i.category ? { cat: i.category } : {}), ...(i.subtype ? { sub: i.subtype } : {}), ...(i.location ? { where: i.location } : {}) },
  };
}

const asSaveable = (i: ListItem) => ({ title: i.name, category: i.category ?? ('activity' as const), subtype: i.subtype ?? 'other', location: i.location ?? '', photoUrl: i.photoUrl });

function ListView({ list, cityName, mine, onEdit }: { list: TravelList; cityName: string; mine: boolean; onEdit: () => void }) {
  const owner = useStore(selectUser(list.ownerId), list.ownerId);
  const theme = useTheme();
  const updated = new Date(list.updatedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  return (
    <View style={{ gap: Spacing.four }}>
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
          {list.ranked ? 'RANKED LIST' : 'LIST'} · {cityName.toUpperCase()}
        </ThemedText>
        <ThemedText type="title" style={styles.title}>
          {list.title}
        </ThemedText>
        <Row style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <ThemedText type="small" themeColor="textSecondary">
            {owner ? (
              <>
                By{' '}
                <Link href={`/people/${list.ownerId}`}>
                  <ThemedText type="small" style={{ color: Accent }}>
                    {owner.name}
                  </ThemedText>
                </Link>
                {' · '}
              </>
            ) : null}
            {placesCount(list)} · Updated {updated}
            {list.visibility === 'private' ? ' · Only you can see it' : ''}
          </ThemedText>
          {mine ? (
            <Pressable onPress={onEdit} accessibilityRole="button" hitSlop={6} style={[styles.pill, { borderColor: theme.backgroundSelected }]}>
              <ThemedText type="small" style={{ fontWeight: '600' }}>
                ✎ Edit list
              </ThemedText>
            </Pressable>
          ) : null}
        </Row>
        {list.intro ? <ThemedText style={styles.intro}>{list.intro}</ThemedText> : null}
      </View>
      {list.items.length === 0 ? (
        <ThemedText themeColor="textSecondary">No places on this list yet.</ThemedText>
      ) : (
        <View style={{ gap: Spacing.four }}>
          {list.items.map((i, n) => (
            <ListEntry key={i.placeKey} item={i} n={list.ranked ? n + 1 : undefined} />
          ))}
        </View>
      )}
    </View>
  );
}

function ListEntry({ item, n }: { item: ListItem; n?: number }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 600;
  const kind = subtypeOf(item.category ?? 'activity', item.subtype ?? 'other').label;
  const heart = { kind: 'place' as const, key: item.placeKey, name: item.name, category: item.category, subtype: item.subtype, location: item.location, photoUrl: item.photoUrl };
  return (
    <View style={[styles.entry, { borderColor: theme.backgroundSelected }]}>
      <Link href={itemHref(item)} asChild>
        <Pressable style={narrow ? { width: '100%' } : { width: 240 }}>
          <PlacePhoto place={{ title: item.name, location: item.location, category: item.category ?? 'activity', subtype: item.subtype ?? 'other', photoUrl: item.photoUrl }} id={item.placeKey} height={narrow ? 190 : 160} />
          {n ? (
            <View style={styles.rank}>
              <ThemedText style={styles.rankText}>{n}</ThemedText>
            </View>
          ) : null}
          <HeartButton thing={heart} />
        </Pressable>
      </Link>
      <View style={{ flex: 1, minWidth: 220, gap: Spacing.one }}>
        <Link href={itemHref(item)}>
          <ThemedText type="smallBold" style={{ fontSize: 19, lineHeight: 24 }}>
            {n && narrow ? `${n}. ` : ''}
            {item.name}
          </ThemedText>
        </Link>
        <ThemedText type="small" themeColor="textSecondary">
          {[kind, item.location].filter(Boolean).join(' · ')}
        </ThemedText>
        {item.note ? <ThemedText style={{ marginTop: Spacing.one }}>{item.note}</ThemedText> : null}
        <View style={{ marginTop: Spacing.one }}>
          <SaveToTrip place={asSaveable(item)} tip={item.note} quiet />
        </View>
      </View>
    </View>
  );
}

function ListEditor({
  list,
  cityKey,
  cityName,
  city,
  first,
  ownerId,
  onDone,
}: {
  list?: TravelList;
  cityKey?: string;
  cityName: string;
  city?: City;
  first?: ListItem;
  ownerId: string;
  onDone: (id: string | null) => void;
}) {
  const theme = useTheme();
  const [title, setTitle] = useState(list?.title ?? '');
  const [intro, setIntro] = useState(list?.intro ?? '');
  const [ranked, setRanked] = useState(list?.ranked ?? true);
  const [isPublic, setPublic] = useState((list?.visibility ?? 'public') === 'public');
  const [items, setItems] = useState<ListItem[]>(list?.items ?? (first ? [first] : []));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const move = (n: number, by: number) =>
    setItems((xs) => {
      const to = n + by;
      if (to < 0 || to >= xs.length) return xs;
      const next = [...xs];
      [next[n], next[to]] = [next[to], next[n]];
      return next;
    });
  const remove = (key: string) => setItems((xs) => xs.filter((x) => x.placeKey !== key));
  const note = (key: string, text: string) => setItems((xs) => xs.map((x) => (x.placeKey === key ? { ...x, note: text } : x)));
  const add = (i: ListItem) => setItems((xs) => (xs.some((x) => x.placeKey === i.placeKey) || xs.length >= MAX_LIST_ITEMS ? xs : [...xs, i]));

  const save = async () => {
    if (!cityKey) return setError('Open this from a city page to pick its places.');
    setBusy(true);
    setError(null);
    const draft: ListDraft = { cityKey, title, intro, ranked, visibility: isPublic ? 'public' : 'private', items };
    try {
      if (list) {
        await updateList(list.id, draft);
        onDone(list.id);
      } else {
        onDone(await createList(ownerId, draft));
      }
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const remove_ = async () => {
    if (!list) return onDone(null);
    setBusy(true);
    try {
      await deleteList(list.id);
      onDone(null);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: Spacing.four }}>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="title" style={styles.title}>
          {list ? 'Edit list' : `Make a list for ${cityName}`}
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          Pick places, put them in order and say why each one made it. Add an intro and it reads as a guide.
        </ThemedText>
      </View>
      <View style={{ gap: Spacing.three, maxWidth: 720 }}>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder={`e.g. Top 10 breakfast spots in ${cityName}`} maxLength={120} />
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Intro (optional)</ThemedText>
          <TextInput
            value={intro}
            onChangeText={setIntro}
            multiline
            maxLength={4000}
            placeholder="Who is this for? How did you pick? Tips that apply to all of them."
            placeholderTextColor={theme.textSecondary}
            style={[styles.textarea, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
          />
        </View>
        <Row style={{ flexWrap: 'wrap' }}>
          <Chip label="Ranked 1, 2, 3…" selected={ranked} onPress={() => setRanked(true)} />
          <Chip label="In no order" selected={!ranked} onPress={() => setRanked(false)} />
          <View style={{ width: Spacing.three }} />
          <Chip label="Public" selected={isPublic} onPress={() => setPublic(true)} />
          <Chip label="Only me" selected={!isPublic} onPress={() => setPublic(false)} />
        </Row>
      </View>

      <View style={{ gap: Spacing.three }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          Places{items.length ? ` (${items.length})` : ''}
        </ThemedText>
        {items.length === 0 ? <ThemedText themeColor="textSecondary">Nothing yet. Add places below.</ThemedText> : null}
        {items.map((i, n) => (
          <View key={i.placeKey} style={[styles.editRow, { borderColor: theme.backgroundSelected }]}>
            <View style={{ width: 72 }}>
              <PlacePhoto place={{ title: i.name, location: i.location, category: i.category ?? 'activity', subtype: i.subtype ?? 'other', photoUrl: i.photoUrl }} id={i.placeKey} height={56} />
            </View>
            <View style={{ flex: 1, minWidth: 200, gap: Spacing.one }}>
              <ThemedText type="smallBold">
                {ranked ? `${n + 1}. ` : ''}
                {i.name}
              </ThemedText>
              <TextInput
                value={i.note ?? ''}
                onChangeText={(t) => note(i.placeKey, t)}
                multiline
                maxLength={1000}
                placeholder="Why it's on the list (optional)"
                placeholderTextColor={theme.textSecondary}
                style={[styles.noteInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
              />
            </View>
            <View style={styles.editActions}>
              <IconButton label="↑" hint="Move up" onPress={() => move(n, -1)} disabled={n === 0} />
              <IconButton label="↓" hint="Move down" onPress={() => move(n, 1)} disabled={n === items.length - 1} />
              <IconButton label="✕" hint="Remove" onPress={() => remove(i.placeKey)} />
            </View>
          </View>
        ))}
      </View>

      <PlacePicker city={city} cityKey={cityKey} chosen={items} onAdd={add} />

      <ErrorText message={error} />
      <Row style={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Button label={busy ? 'Saving…' : list ? 'Save list' : 'Create list'} onPress={save} disabled={busy || !title.trim()} />
        <Button label="Cancel" variant="secondary" onPress={() => (list ? onDone(list.id) : router.back())} disabled={busy} />
        {list ? (
          confirmDelete ? (
            <Button label="Yes, delete it" variant="danger" onPress={remove_} disabled={busy} />
          ) : (
            <Pressable onPress={() => setConfirmDelete(true)} hitSlop={6}>
              <ThemedText type="small" themeColor="textSecondary">
                Delete list
              </ThemedText>
            </Pressable>
          )
        ) : null}
      </Row>
    </View>
  );
}

function IconButton({ label, hint, onPress, disabled }: { label: string; hint: string; onPress: () => void; disabled?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={hint}
      style={[styles.iconButton, { borderColor: theme.backgroundSelected, opacity: disabled ? 0.3 : 1 }]}>
      <ThemedText type="small">{label}</ThemedText>
    </Pressable>
  );
}

/**
 * Where list places come from: your hearts in this city first, then a search over the city's places
 * (things to do and hotels travellers have been to).
 */
function PlacePicker({ city, cityKey, chosen, onAdd }: { city?: City; cityKey?: string; chosen: ListItem[]; onAdd: (i: ListItem) => void }) {
  const theme = useTheme();
  const hearts = useStore(selectMyHearts);
  const [query, setQuery] = useState('');
  const taken = new Set(chosen.map((c) => c.placeKey));
  const fromHearts = hearts
    .filter((h) => h.kind === 'place' && cityKey && h.key.startsWith(`${cityKey}/`) && !taken.has(h.key))
    .map((h): ListItem => ({ placeKey: h.key, name: h.name, category: h.category, subtype: h.subtype, location: h.location, photoUrl: h.photoUrl }));
  const all = useMemo(() => (city ? [...city.places, ...city.stays, ...city.dayTrips] : []), [city]);
  const found = all
    .filter((p) => placeMatches(p, query))
    .map(placeAsItem)
    .filter((i, n, xs) => !taken.has(i.placeKey) && xs.findIndex((x) => x.placeKey === i.placeKey) === n)
    .slice(0, query ? 12 : 8);
  const hearted = query ? fromHearts.filter((h) => h.name.toLowerCase().includes(query.toLowerCase())) : fromHearts;
  return (
    <View style={[styles.picker, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold">Add places</ThemedText>
      <SearchBox value={query} onChange={setQuery} placeholder={city ? `Search places in ${city.name}` : 'Search places'} />
      {hearted.length > 0 && (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" themeColor="textSecondary">
            From your hearts
          </ThemedText>
          <View style={styles.choices}>
            {hearted.slice(0, 12).map((i) => (
              <Choice key={i.placeKey} item={i} onPress={() => onAdd(i)} />
            ))}
          </View>
        </View>
      )}
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary">
          {query ? 'Matching places' : 'Popular with travellers'}
        </ThemedText>
        {found.length ? (
          <View style={styles.choices}>
            {found.map((i) => (
              <Choice key={i.placeKey} item={i} onPress={() => onAdd(i)} />
            ))}
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {city ? 'Nothing matches. Places get here when travellers add them to a trip.' : 'Loading places…'}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

function Choice({ item, onPress }: { item: ListItem; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.choice, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <ThemedText type="small" numberOfLines={1}>
        ＋ {item.name}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 34, lineHeight: 40 },
  kicker: { letterSpacing: 0.8, fontWeight: '600', fontSize: 12 },
  intro: { fontSize: 17, lineHeight: 26, maxWidth: 760 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 4 },
  entry: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, borderBottomWidth: 1, paddingBottom: Spacing.four },
  rank: { position: 'absolute', left: 10, top: 10, minWidth: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  rankText: { color: '#fff', fontWeight: '800', fontSize: 16, lineHeight: 20 },
  textarea: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 110, fontSize: 16, textAlignVertical: 'top' },
  noteInput: { borderWidth: 1, borderRadius: 10, padding: Spacing.two, minHeight: 44, fontSize: 15, textAlignVertical: 'top' },
  editRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, borderBottomWidth: 1, paddingBottom: Spacing.three, alignItems: 'flex-start' },
  editActions: { flexDirection: 'row', gap: Spacing.one },
  iconButton: { borderWidth: 1, borderRadius: 8, width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  picker: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  choice: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6, maxWidth: 320 },
});
