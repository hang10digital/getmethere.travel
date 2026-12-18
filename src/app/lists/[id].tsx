import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { BackLink } from '@/components/hero-top';
import { areaHref } from '@/lib/page-links';
import { Avatar } from '@/components/avatar';
import { SearchBox } from '@/components/explore-ui';
import { HeartButton, useThingStats } from '@/components/heart-button';
import { CardStats } from '@/components/card-stats';
import { ListCard, listHeart, listPhotos, photoSubject, placeAsItem, useCityLists } from '@/components/list-ui';
import { ListCoverSheet, ListPhotoSheet } from '@/components/list-photo-picker';
import { LineIcon } from '@/components/line-icon';
import { Photo, PlacePhoto, placeHeart } from '@/components/place-card';
import { SaveToTrip } from '@/components/save-to-trip';
import { SaveToTripLink } from '@/components/trip-save';
import { StaysMap, type MapPin } from '@/components/stays-map';
import { heading, ThemedText } from '@/components/themed-text';
import { Button, CharCount, ErrorText, Field, Grid, Row, Screen, Segmented } from '@/components/ui';
import { LIMITS } from '@/lib/limits';
import { Accent, Spacing } from '@/constants/theme';
import { useCityTrips } from '@/hooks/use-cities';
import { useTheme } from '@/hooks/use-theme';
import { loadThingCosts, siteSearchNames } from '@/lib/api';
import { areaNamed, useCityAreas, type CityArea } from '@/lib/areas';
import { cityKeyFromParam, citySlug, placeMatches, type City } from '@/lib/discover';
import { flag, searchCountries } from '@/lib/countries';
import { countryHref } from '@/lib/country-links';
import { subtypeOf } from '@/lib/item-types';
import { usePlaceCoords } from '@/lib/place-coords';
import { costLabel, guessCost, type CostBand } from '@/lib/thing-filters';
import {
  cityItemKey,
  cityOfItem,
  createList,
  deleteList,
  isCityItem,
  isCountryItem,
  isWholeItem,
  countryItemKey,
  countryOfItem,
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
import { NotFoundView } from '@/components/not-found-view';
import { TravelLoading } from '@/components/travel-loading';
import type { Category } from '@/lib/types';
import { askToJoin } from '@/lib/join-prompt';
import { usePageMeta } from '@/lib/page-meta';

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
  usePageMeta(
    list && !isNew
      ? {
          title: list.title,
          description: list.intro || `${list.title}: a list of ${list.items.length} places in ${cityName}, made by a traveller.`,
          image: list.coverUrl,
          noindex: list.visibility !== 'public',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: list.title,
            numberOfItems: list.items.length,
            itemListElement: list.items.slice(0, 50).map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name })),
          },
        }
      : isNew
        ? { title: 'New list', noindex: true }
        : null,
  );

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
    if (!loading && !error) return <NotFoundView title="List not found" message="It may be private, or it was deleted." />;
    return (
      <Screen>
        <ErrorText message={error} />
        {loading && <TravelLoading />}
      </Screen>
    );
  }

  const first: ListItem | undefined =
    isNew && p.add && p.name
      ? { placeKey: p.add, name: p.name, category: (p.cat || undefined) as Category | undefined, subtype: p.sub || undefined, location: p.where || undefined }
      : undefined;

  return (
    <Screen>
      <BackLink
        parent={cityKey ? { label: cityName, href: `/places/${citySlug(cityKey)}` } : { label: 'Lists', href: '/world/lists' }}
        title={list?.title ?? 'New list'}
      />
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
            if (!id) router.replace(cityKey ? `/places/${citySlug(cityKey)}` : '/world/lists');
          }}
        />
      ) : list ? (
        <ListView list={list} city={city} cityName={cityName} mine={user?.id === list.ownerId} onEdit={() => setEditing(true)} />
      ) : null}
    </Screen>
  );
}

const titleCase = (s: string) => s.replace(/\b\p{L}/gu, (c) => c.toUpperCase());

/** A list item's place page. */
function itemHref(i: ListItem) {
  if (isCityItem(i)) return { pathname: '/places/[city]' as const, params: { city: citySlug(cityOfItem(i)) } };
  if (isCountryItem(i)) return countryHref(countryOfItem(i));
  const [cityKey, key] = [i.placeKey.slice(0, i.placeKey.indexOf('/')), i.placeKey.slice(i.placeKey.indexOf('/') + 1)];
  return {
    pathname: '/places/[city]/[place]' as const,
    params: { city: citySlug(cityKey), place: key, name: i.name, ...(i.category ? { cat: i.category } : {}), ...(i.subtype ? { sub: i.subtype } : {}), ...(i.location ? { where: i.location } : {}) },
  };
}

const asSaveable = (i: ListItem) => ({ title: i.name, category: i.category ?? ('activity' as const), subtype: i.subtype ?? 'other', location: i.location ?? '', photoUrl: i.photoUrl });

/** A list item's place page as a plain path, for map pins. */
const itemPath = (i: ListItem) => {
  const h = itemHref(i);
  if (typeof h === 'string' || !('place' in h.params)) return typeof h === 'string' ? h : `/places/${h.params.city}`;
  return `/places/${h.params.city}/${h.params.place}?name=${encodeURIComponent(i.name)}`;
};

type ItemFacts = { area?: CityArea; cost?: string };

/**
 * What each place on a list adds up to: its neighbourhood (matched by name, else where OpenStreetMap puts
 * it), its cost ("Free", "$$": travellers' prices, else a guess) and where it is on the map.
 */
function useItemFacts(list: TravelList, city: City | undefined, cityName: string) {
  const areas = useCityAreas(city);
  const lookups = useMemo(() => list.items.filter((i) => !isWholeItem(i)).map((i) => ({ key: i.placeKey, name: i.name, town: i.location || cityName })), [list.items, cityName]);
  const where = usePlaceCoords(lookups);
  const [known, setKnown] = useState<Record<string, { band: number }>>({});
  const sig = list.items.filter((i) => !isWholeItem(i)).map((i) => i.placeKey).join('|');
  useEffect(() => {
    let live = true;
    loadThingCosts(sig ? sig.split('|') : []).then((c) => live && setKnown(c));
    return () => {
      live = false;
    };
  }, [sig]);
  const facts = useMemo(() => {
    const byPlace = new Map<string, CityArea>();
    for (const a of areas) for (const p of [...a.places, ...a.stays]) if (!byPlace.has(placeHeart(p).key)) byPlace.set(placeHeart(p).key, a);
    const out: Record<string, ItemFacts> = {};
    for (const i of list.items.filter((x) => !isWholeItem(x))) {
      let area = byPlace.get(i.placeKey);
      if (!area) {
        const found = where[i.placeKey];
        for (const n of found?.areas ?? (found?.area ? [found.area] : [])) {
          area = areaNamed(areas, n);
          if (area) break;
        }
      }
      const k = known[i.placeKey];
      const band = k && k.band >= 0 && k.band <= 3 ? (k.band as CostBand) : i.category === 'stay' ? undefined : guessCost({ title: i.name, subtype: i.subtype ?? 'other' });
      out[i.placeKey] = { area: area && !area.hidden ? area : undefined, cost: band === undefined ? undefined : costLabel({ band, guess: !k }) };
    }
    return out;
  }, [areas, list.items, where, known]);
  const pins: MapPin[] = list.items.flatMap((i, n) => {
    const at = where[i.placeKey]?.at;
    return at ? [{ key: i.placeKey, name: i.name, label: String(n + 1), at, href: itemPath(i) }] : [];
  });
  const pending = list.items.filter((i) => !isWholeItem(i) && where[i.placeKey] === undefined).length;
  return { facts, pins, pending };
}

function ListView({ list, city, cityName, mine, onEdit }: { list: TravelList; city?: City; cityName: string; mine: boolean; onEdit: () => void }) {
  const owner = useStore(selectUser(list.ownerId), list.ownerId);
  const me = useStore(selectCurrentUser);
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 1000;
  const [active, setActive] = useState<string | null>(null);
  const updated = new Date(list.updatedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  const { facts, pins, pending } = useItemFacts(list, city, cityName);
  const { lists: cityLists } = useCityLists(list.cityKey || undefined);
  const more = cityLists.filter((l) => l.id !== list.id && l.visibility === 'public' && l.items.length);
  const byOwner = more.filter((l) => l.ownerId === list.ownerId);
  const others = more.filter((l) => l.ownerId !== list.ownerId);
  const neighbourhoods = [...new Map(Object.values(facts).flatMap((f) => (f.area ? [[f.area.key, f.area] as const] : []))).values()];

  const side = (
    <View style={{ gap: Spacing.three }}>
      {Platform.OS === 'web' && (pins.length > 0 || pending > 0) ? (
        <View style={[styles.mapBox, { borderColor: theme.backgroundSelected }]}>
          {pins.length ? (
            <StaysMap pins={pins} active={active} onHover={setActive} height={wide ? 380 : 280} pending={pending} />
          ) : (
            <View style={[styles.mapEmpty, { backgroundColor: theme.backgroundElement, height: wide ? 380 : 280 }]}>
              <ThemedText type="small" themeColor="textSecondary">
                Finding these places on the map…
              </ThemedText>
            </View>
          )}
        </View>
      ) : null}
      <ListActions list={list} mine={mine} signedIn={!!me} myId={me?.id} />
      {neighbourhoods.length > 0 && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Neighbourhoods on this list</ThemedText>
          <View style={styles.choices}>
            {neighbourhoods.map((a) => (
              <Link key={a.key} href={areaHref(a)} asChild>
                <Pressable style={StyleSheet.flatten([styles.areaPill, { borderColor: theme.backgroundSelected }])}>
                  <ThemedText type="small">📍 {a.name}</ThemedText>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={{ gap: Spacing.five }}>
      <ListHero list={list} />
      <View style={{ gap: Spacing.three }}>
        <ThemedText type="small" style={[styles.kicker, { color: Accent }]}>
          {list.ranked ? `TOP ${list.items.length}` : 'LIST'}{cityName ? ` · ${cityName.toUpperCase()}` : ''}
        </ThemedText>
        <ThemedText {...heading(1)} type="title" style={[styles.title, wide ? null : { fontSize: 30, lineHeight: 36 }]}>
          {list.title}
        </ThemedText>
        <Row style={{ alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three }}>
          {owner ? (
            <Link href={`/people/${list.ownerId}`} asChild>
              <Pressable style={styles.author}>
                <Avatar user={owner} size={44} />
                <View>
                  <ThemedText type="smallBold">{owner.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {owner.homeCity ? `${owner.homeCity} · ` : ''}
                    {placesCount(list)} · Updated {updated}
                  </ThemedText>
                </View>
              </Pressable>
            </Link>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {placesCount(list)} · Updated {updated}
            </ThemedText>
          )}
          {list.visibility === 'private' ? (
            <ThemedText type="small" themeColor="textSecondary">
              🔒 Only you can see it
            </ThemedText>
          ) : (
            <>
              <HeartButton thing={listHeart(list, cityName)} look="text" withLabel />
              <SaveToTripLink thing={listHeart(list, cityName)} />
            </>
          )}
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

      <View style={wide ? styles.columns : { gap: Spacing.five }}>
        {!wide && side}
        <View style={{ flex: 1, minWidth: 0, gap: Spacing.four }}>
          {list.items.length === 0 ? (
            <ThemedText themeColor="textSecondary">No places on this list yet.</ThemedText>
          ) : (
            list.items.map((i, n) => (
              <ListEntry
                key={i.placeKey}
                item={i}
                n={n + 1}
                ranked={list.ranked}
                facts={facts[i.placeKey]}
                active={active === i.placeKey}
                onHover={setActive}
              />
            ))
          )}
        </View>
        {wide && <View style={styles.side}>{side}</View>}
      </View>

      {byOwner.length > 0 && <MoreLists title={`More from ${owner?.name ?? 'this traveller'}`} lists={byOwner} />}
      {others.length > 0 && cityName ? <MoreLists title={`More lists for ${cityName}`} lists={others} /> : null}
    </View>
  );
}

/** A collage of the list's cover (or first photo) big, and up to three more small beside it on wide screens. */
function ListHero({ list }: { list: TravelList }) {
  const { width } = useWindowDimensions();
  const items = listPhotos(list, width >= 760 ? 4 : 1);
  if (!items.length) return null;
  const photo = (p: (typeof items)[number], height: number) =>
    'cover' in p ? (
      <Photo id={`${list.id}-cover`} url={p.cover} icon="📝" height={height} alt={list.title} />
    ) : (
      <PlacePhoto place={photoSubject(p.item)} id={p.item.placeKey} height={height} />
    );
  const tall = width >= 760 ? 340 : 220;
  return (
    <View style={styles.hero}>
      <View style={{ flex: 2, minWidth: 0 }}>{photo(items[0], tall)}</View>
      {items.length > 1 && (
        <View style={{ flex: 1, minWidth: 0, gap: Spacing.two }}>
          {items.slice(1).map((i) => (
            <View key={'cover' in i ? 'cover' : i.item.placeKey} style={{ flex: 1 }}>
              {photo(i, (tall - Spacing.two * (items.length - 2)) / (items.length - 1))}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

/** Add every place to a trip, copy the list to make your own version, or share its link. */
function ListActions({ list, mine, signedIn, myId }: { list: TravelList; mine: boolean; signedIn: boolean; myId?: string }) {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const share = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      setError('Could not copy the link.');
    }
  };
  const copy = async () => {
    if (!myId) return askToJoin({ reason: 'copy', name: list.title })
    setBusy(true);
    setError(null);
    try {
      const id = await createList(myId, {
        cityKey: list.cityKey,
        title: `${list.title} (my copy)`.slice(0, 120),
        intro: list.intro,
        ranked: list.ranked,
        visibility: 'private',
        coverUrl: list.coverUrl,
        items: list.items,
      });
      router.push(`/lists/${id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={[styles.actions, { backgroundColor: theme.backgroundElement }]}>
      {list.items.some((i) => !isWholeItem(i)) && (
        <SaveToTrip places={list.items.filter((i) => !isWholeItem(i)).map(asSaveable)} label={`+ Add all ${list.items.filter((i) => !isWholeItem(i)).length} to a trip`} />
      )}
      <Row style={{ flexWrap: 'wrap', gap: Spacing.three }}>
        {!mine && (
          <Pressable onPress={copy} disabled={busy} accessibilityRole="button" hitSlop={6}>
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              {busy ? 'Copying…' : signedIn ? '⧉ Copy to my lists' : '⧉ Sign in to copy this list'}
            </ThemedText>
          </Pressable>
        )}
        {Platform.OS === 'web' && (
          <Pressable onPress={share} accessibilityRole="button" hitSlop={6}>
            <ThemedText type="small" style={{ fontWeight: '600' }}>
              {copied ? '✓ Link copied' : '🔗 Share'}
            </ThemedText>
          </Pressable>
        )}
      </Row>
      <ErrorText message={error} />
    </View>
  );
}

function MoreLists({ title, lists }: { title: string; lists: TravelList[] }) {
  return (
    <View style={{ gap: Spacing.three }}>
      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
        {title}
      </ThemedText>
      <Grid minWidth={260} max={3}>
        {lists.slice(0, 3).map((l) => (
          <ListCard key={l.id} list={l} />
        ))}
      </Grid>
    </View>
  );
}

function ListEntry({
  item,
  n,
  ranked,
  facts,
  active,
  onHover,
}: {
  item: ListItem;
  n: number;
  ranked: boolean;
  facts?: ItemFacts;
  active: boolean;
  onHover: (key: string | null) => void;
}) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 600;
  const whole = isWholeItem(item);
  const kind = whole ? { icon: isCityItem(item) ? '🏙️' : '🌍', label: isCityItem(item) ? 'City' : 'Country' } : subtypeOf(item.category ?? 'activity', item.subtype ?? 'other');
  const stats = useThingStats('place', item.placeKey);
  const heart = { kind: 'place' as const, key: item.placeKey, name: item.name, category: item.category, subtype: item.subtype, location: item.location, photoUrl: item.photoUrl };
  const hover = Platform.OS === 'web' ? { onHoverIn: () => onHover(item.placeKey), onHoverOut: () => onHover(null) } : {};
  return (
    <Pressable {...hover} style={[styles.entry, { borderColor: active ? Accent : theme.backgroundSelected, backgroundColor: theme.background }]}>
      <Link href={itemHref(item)} asChild>
        <Pressable style={narrow ? { width: '100%' } : { width: 260 }}>
          <PlacePhoto place={{ title: item.name, location: item.location, category: item.category ?? 'activity', subtype: item.subtype ?? 'other', photoUrl: item.photoUrl }} id={item.placeKey} height={narrow ? 200 : 180} />
          <View style={[styles.rank, ranked ? styles.rankBig : null]}>
            <ThemedText style={[styles.rankText, ranked ? { fontSize: 20, lineHeight: 24 } : null]}>{n}</ThemedText>
          </View>
        </Pressable>
      </Link>
      <View style={{ flex: 1, minWidth: 220, gap: Spacing.two }}>
        <Link href={itemHref(item)}>
          <ThemedText type="smallBold" style={{ fontSize: 20, lineHeight: 26 }}>
            {item.name}
          </ThemedText>
        </Link>
        <View style={styles.chips}>
          <Tag text={`${kind.icon} ${kind.label}`} />
          {facts?.area ? (
            <Link href={areaHref(facts.area)}>
              <Tag text={`📍 ${facts.area.name}`} link />
            </Link>
          ) : item.location ? (
            <Tag text={`📍 ${item.location}`} />
          ) : null}
          {facts?.cost ? <Tag text={facts.cost} /> : null}
        </View>
        {whole ? null : <CardStats stats={stats} save={heart} />}
        {item.note ? (
          <View style={[styles.note, { borderColor: Accent }]}>
            <ThemedText style={{ fontSize: 16, lineHeight: 24 }}>{item.note}</ThemedText>
          </View>
        ) : null}
        <Row style={{ marginTop: Spacing.one, gap: Spacing.four, flexWrap: 'wrap', alignItems: 'center' }}>
          {whole ? null : <SaveToTrip place={asSaveable(item)} quiet />}
          <Link href={itemHref(item)}>
            <ThemedText type="small" themeColor="textSecondary">
              {whole ? 'Open page →' : 'Details, votes and photos →'}
            </ThemedText>
          </Link>
        </Row>
      </View>
    </Pressable>
  );
}

function Tag({ text, link }: { text: string; link?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.tag, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small" style={link ? { color: Accent, fontWeight: '600' } : { fontWeight: '500' }}>
        {text}
      </ThemedText>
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
  const [cover, setCover] = useState<string | undefined>(list?.coverUrl);
  const [coverOpen, setCoverOpen] = useState(false);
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
  const setPhoto = (key: string, url: string | undefined) => setItems((xs) => xs.map((x) => (x.placeKey === key ? { ...x, photoUrl: url } : x)));
  // Whose photo is being picked (tap a photo in the list below).
  const [photoFor, setPhotoFor] = useState<string | null>(null);
  const picking = items.find((i) => i.placeKey === photoFor);
  const add = (i: ListItem) => setItems((xs) => (xs.some((x) => x.placeKey === i.placeKey) || xs.length >= MAX_LIST_ITEMS ? xs : [...xs, i]));

  const save = async () => {
    setBusy(true);
    setError(null);
    const draft: ListDraft = { cityKey: cityKey ?? '', title, intro, ranked, visibility: isPublic ? 'public' : 'private', items, coverUrl: cover };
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
        <ThemedText {...heading(1)} type="title" style={styles.title}>
          {list ? 'Edit list' : cityName ? `Make a list for ${cityName}` : 'Make a list'}
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          Pick places or whole cities, put them in order and say why each one made it. Tap a photo to choose another or upload your own. Add an intro and it reads as a guide.
        </ThemedText>
      </View>
      <View style={{ gap: Spacing.three, maxWidth: 720 }}>
        <Field label="Title" value={title} onChangeText={setTitle} placeholder={cityName ? `e.g. Top 10 breakfast spots in ${cityName}` : 'e.g. My favourite cities'} maxLength={LIMITS.listTitle} />
        <View style={{ gap: Spacing.one }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <ThemedText type="smallBold">Intro (optional)</ThemedText>
            <CharCount value={intro} max={LIMITS.listIntro} />
          </Row>
          <TextInput
            value={intro}
            onChangeText={setIntro}
            multiline
            maxLength={LIMITS.listIntro}
            placeholder="Who is this for? How did you pick? Tips that apply to all of them."
            placeholderTextColor={theme.textSecondary}
            style={[styles.textarea, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
          />
        </View>
        <Row style={{ flexWrap: 'wrap' }}>
          <Segmented
            options={[{ value: 'ranked', label: 'Ranked 1, 2, 3…' }, { value: 'loose', label: 'In no order' }]}
            value={ranked ? 'ranked' : 'loose'}
            onChange={(v) => setRanked(v === 'ranked')}
          />
          <View style={{ width: Spacing.three }} />
          <Segmented
            options={[{ value: 'public', label: 'Public' }, { value: 'me', label: 'Only me' }]}
            value={isPublic ? 'public' : 'me'}
            onChange={(v) => setPublic(v === 'public')}
          />
        </Row>
      </View>

      {items.length ? (
        <Pressable onPress={() => setCoverOpen(true)} accessibilityRole="button" accessibilityLabel="Change the list's cover photo" style={styles.coverRow}>
          <View style={{ width: 132 }}>
            {cover ? <Photo id="list-cover" url={cover} icon="📝" height={80} tag={false} /> : <PlacePhoto place={photoSubject(items[0])} id={items[0].placeKey} height={80} />}
            <View style={styles.photoBadge}>
              <LineIcon name="image" color="#fff" size={13} />
            </View>
          </View>
          <View style={{ gap: 2, flexShrink: 1 }}>
            <ThemedText type="smallBold">Cover photo</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {cover ? 'Your pick, at the top of the list and on its cards' : `${items[0].name}'s photo, until you pick one`}
            </ThemedText>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Change cover
            </ThemedText>
          </View>
        </Pressable>
      ) : null}
      {coverOpen ? <ListCoverSheet items={items} cover={cover} onPick={setCover} onClose={() => setCoverOpen(false)} /> : null}

      <View style={{ gap: Spacing.three }}>
        <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
          On this list{items.length ? ` (${items.length})` : ''}
        </ThemedText>
        {items.length === 0 ? <ThemedText themeColor="textSecondary">Nothing yet. Add cities, countries or places below.</ThemedText> : null}
        {items.map((i, n) => (
          <View key={i.placeKey} style={[styles.editRow, { borderColor: theme.backgroundSelected }]}>
            <Pressable
              onPress={() => setPhotoFor(i.placeKey)}
              accessibilityRole="button"
              accessibilityLabel={`Change the photo for ${i.name}`}
              style={{ width: 96, gap: 4 }}>
              <View>
                <PlacePhoto place={{ title: i.name, location: i.location, category: i.category ?? 'activity', subtype: i.subtype ?? 'other', photoUrl: i.photoUrl }} id={i.placeKey} height={72} />
                <View style={styles.photoBadge}>
                  <LineIcon name="image" color="#fff" size={13} />
                </View>
              </View>
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600', fontSize: 12, lineHeight: 16 }}>
                Change photo
              </ThemedText>
            </Pressable>
            <View style={{ flex: 1, minWidth: 200, gap: Spacing.one }}>
              <ThemedText type="smallBold">
                {ranked ? `${n + 1}. ` : ''}
                {i.name}
              </ThemedText>
              <TextInput
                value={i.note ?? ''}
                onChangeText={(t) => note(i.placeKey, t)}
                multiline
                maxLength={LIMITS.listNote}
                placeholder="Why it's on the list (optional)"
                placeholderTextColor={theme.textSecondary}
                style={[styles.noteInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
              />
              <CharCount value={i.note} max={LIMITS.listNote} />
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
      {picking ? <ListPhotoSheet item={picking} onPick={(url) => setPhoto(picking.placeKey, url)} onClose={() => setPhotoFor(null)} /> : null}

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
 * Where list items come from: your hearts, then a search over cities, countries and places. In a city's list
 * the search starts with that city's own places; anywhere else it searches the whole catalogue by name.
 */
function PlacePicker({ city, cityKey, chosen, onAdd }: { city?: City; cityKey?: string; chosen: ListItem[]; onAdd: (i: ListItem) => void }) {
  const theme = useTheme();
  const hearts = useStore(selectMyHearts);
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<{ q: string; cities: ListItem[]; places: ListItem[] } | null>(null);
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let live = true;
    const t = setTimeout(() => {
      siteSearchNames(q)
        .then((r) => {
          if (!live) return;
          setRemote({
            q,
            cities: (r?.cities ?? []).map((c): ListItem => ({ placeKey: cityItemKey(c.key), name: c.name, subtype: 'city', location: c.country })),
            places: (r?.places ?? []).map((p): ListItem => ({ placeKey: p.placeKey, name: p.name, category: p.category === 'stay' ? 'stay' : 'activity', subtype: p.subtype, location: p.location })),
          });
        })
        .catch(() => live && setRemote({ q, cities: [], places: [] }));
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  const searching = q.length >= 2 && remote?.q !== q;
  const taken = new Set(chosen.map((c) => c.placeKey));
  const fresh = (xs: ListItem[]) => xs.filter((i, n) => !taken.has(i.placeKey) && xs.findIndex((x) => x.placeKey === i.placeKey) === n);

  const fromHearts = hearts
    .filter((h) => h.kind === 'place' && (!cityKey || h.key.startsWith(`${cityKey}/`)))
    .map((h): ListItem => ({ placeKey: h.key, name: h.name, category: h.category, subtype: h.subtype, location: h.location, photoUrl: h.photoUrl }));
  const hearted = fresh(q ? fromHearts.filter((h) => h.name.toLowerCase().includes(q.toLowerCase())) : fromHearts).slice(0, 12);

  const all = useMemo(() => (city ? [...city.places, ...city.stays, ...city.dayTrips] : []), [city]);
  const local = city ? all.filter((p) => placeMatches(p, query)).map(placeAsItem) : [];
  const countries = q.length >= 2 ? searchCountries(q, 4).map((c): ListItem => ({ placeKey: countryItemKey(c.code), name: `${flag(c.code)} ${c.name}`, subtype: 'country', location: c.continent })) : [];
  const cities = q.length >= 2 && remote?.q === q ? remote.cities : [];
  const places = fresh(q.length >= 2 ? [...local, ...(remote?.q === q ? remote.places : [])] : local).slice(0, q ? 12 : 8);

  const group = (label: string, items: ListItem[]) =>
    items.length ? (
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
        <View style={styles.choices}>
          {items.map((i) => (
            <Choice key={i.placeKey} item={i} onPress={() => onAdd(i)} />
          ))}
        </View>
      </View>
    ) : null;
  const nothing = !hearted.length && !fresh(countries).length && !fresh(cities).length && !places.length;
  return (
    <View style={[styles.picker, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold">Add cities, countries or places</ThemedText>
      <SearchBox value={query} onChange={setQuery} placeholder={city ? `Search ${city.name}, or any city, country or place` : 'Search a city, country or place'} />
      {group('From your saves', hearted)}
      {group('Countries', fresh(countries))}
      {group('Cities', fresh(cities))}
      {group(q ? 'Matching places' : city ? 'Popular with travellers' : '', places)}
      {nothing ? (
        <ThemedText type="small" themeColor="textSecondary">
          {searching ? 'Searching…' : q.length >= 2 ? 'Nothing matches. Try another spelling.' : 'Type a city, country or place to add it.'}
        </ThemedText>
      ) : null}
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
  intro: { fontSize: 17, lineHeight: 26 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 4 },
  entry: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, borderWidth: 1, borderRadius: 20, padding: Spacing.three },
  rank: { position: 'absolute', left: 10, top: 10, minWidth: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  rankBig: { minWidth: 42, height: 42, borderRadius: 21, backgroundColor: Accent, borderWidth: 2, borderColor: '#fff' },
  hero: { flexDirection: 'row', gap: Spacing.two, borderRadius: 24, overflow: 'hidden' },
  author: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  columns: { flexDirection: 'row', gap: Spacing.five, alignItems: 'flex-start' },
  side: { width: 380, position: 'sticky' as 'relative', top: Spacing.three } as object,
  mapBox: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  mapEmpty: { alignItems: 'center', justifyContent: 'center' },
  actions: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  areaPill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  note: { borderLeftWidth: 3, paddingLeft: Spacing.three, marginTop: Spacing.one },
  rankText: { color: '#fff', fontWeight: '800', fontSize: 16, lineHeight: 20 },
  textarea: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, minHeight: 110, fontSize: 16, textAlignVertical: 'top' },
  noteInput: { borderWidth: 1, borderRadius: 10, padding: Spacing.two, minHeight: 44, fontSize: 15, textAlignVertical: 'top' },
  editRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, borderBottomWidth: 1, paddingBottom: Spacing.three, alignItems: 'flex-start' },
  editActions: { flexDirection: 'row', gap: Spacing.one },
  coverRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, maxWidth: 720 },
  photoBadge: { position: 'absolute', right: 4, bottom: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  iconButton: { borderWidth: 1, borderRadius: 8, width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  picker: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  choice: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: 6, maxWidth: 320 },
});
