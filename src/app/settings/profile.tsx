import { Image } from '@/components/image';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { AirportField } from '@/components/airport-field';
import { Avatar } from '@/components/avatar';
import { AvatarLibrary } from '@/components/avatar-library';
import { DreamField } from '@/components/dream-field';
import { cityAirportCodes, HomeCityField, homeCityPlace } from '@/components/home-city-field';
import { ProfilePrivacyFields } from '@/components/profile-privacy';
import { SettingsShell } from '@/components/settings-shell';
import { ThemedText } from '@/components/themed-text';
import { CardAction } from '@/components/trip-card';
import { Button, CharCount, Chip, ErrorText, Field, Row } from '@/components/ui';
import { UsernameField, type UsernameStatus } from '@/components/username-field';
import { Accent, coverGradient, Spacing } from '@/constants/theme';
import { useBadgeReport } from '@/hooks/use-badge-report';
import { RankEmblem, RankPill } from '@/components/badge-ui';
import type { BadgeReport } from '@/lib/badges';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadItemsFor, loadMyTrips, updateProfile } from '@/lib/api';
import { isLibraryAvatar } from '@/lib/avatars';
import { CITY_COVERS } from '@/lib/city-covers-data';
import { curatedCover } from '@/lib/city-photos';
import { cityKeyOf } from '@/lib/discover';
import { countryByCode, flag, searchCountries } from '@/lib/countries';
import { airportByCode, airportLabel } from '@/lib/flight-times';
import { LIMITS } from '@/lib/limits';
import { pickAndUploadPhoto } from '@/lib/photos';
import {
  BIO_MAX,
  cleanInstagram,
  countriesFromTrips,
  joinName,
  MAX_DREAMS,
  MAX_STYLES,
  nameParts,
  normalizeAirport,
  suggestHandle,
  TRAVEL_STYLES,
} from '@/lib/profile';
import { getState, selectAuthReady, selectCurrentUser, selectMyTripsAll, useStore, type State } from '@/lib/store';
import type { ProfileVisibility, User } from '@/lib/types';
import '@/lib/geo-now';

/** Cities whose hand-picked cover photos fill the cover library after your own places. */
const LIBRARY_CITIES = ['san diego', 'paris', 'tokyo', 'london', 'new york', 'sydney', 'rome', 'lisbon', 'barcelona', 'cape town', 'rio de janeiro', 'kyoto', 'reykjavik', 'san francisco'];
const titleCase = (k: string) => k.replace(/\b\w/g, (c) => c.toUpperCase());

const selectMyItems = (s: State) => {
  const ids = new Set(selectMyTripsAll(s).map((t) => t.id));
  return s.items.filter((i) => ids.has(i.tripId));
};

export default function ProfileSettingsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <Editor user={user} />;
}

/**
 * Edit profile: who you are (photo, first and last name, username), where home is (a city and an airport
 * picked from our own lists, so they match city pages and flight search exactly), a few words about you,
 * a cover photo, and your travels. A live preview beside the form shows what others will see.
 * Privacy and display preferences live in Settings.
 */
function Editor({ user }: { user: User }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const myTrips = useStore(selectMyTripsAll);
  const myItems = useStore(selectMyItems);
  useLoad(async () => {
    await loadMyTrips();
    await loadItemsFor(selectMyTripsAll(getState()).map((t) => t.id));
  }, user.id);

  const parts = nameParts(user);
  const [first, setFirst] = useState(parts.first);
  const [last, setLast] = useState(parts.last);
  const [username, setUsername] = useState(user.username || '');
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('empty');
  const [suggested] = useState(() => suggestHandle(user.name));
  const [homeCity, setHomeCity] = useState(user.homeCity ?? '');
  const [airport, setAirport] = useState(user.homeAirport ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [instagram, setInstagram] = useState(user.instagram ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [coverUrl, setCoverUrl] = useState(user.profileCoverUrl ?? '');
  const [styles_, setStyles] = useState<string[]>(user.travelStyles ?? []);
  const [dreams, setDreams] = useState<string[]>(user.dreamDestinations ?? []);
  const [visited, setVisited] = useState<string[]>(user.countriesVisited ?? []);
  const [hiddenCountries, setHiddenCountries] = useState<string[]>(user.countriesHidden ?? []);
  const [countryQuery, setCountryQuery] = useState('');
  const [uploading, setUploading] = useState<'avatar' | 'cover' | null>(null);
  const [showLibrary, setShowLibrary] = useState(false);
  const badges = useBadgeReport(user.id).report; // which traveller skins are unlocked
  const [visibility, setVisibility] = useState<ProfileVisibility>(user.profileVisibility ?? 'travellers');
  const [showUpcoming, setShowUpcoming] = useState(user.showUpcomingTrips !== false);
  const [showRank, setShowRank] = useState(!!user.showRank);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onUsernameStatus = useCallback((s: UsernameStatus) => setUsernameStatus(s), []);

  // Countries from trips that have ended count on their own; ones added by hand are kept in visited.
  const detected = countriesFromTrips(myTrips, myItems);
  const fromTrips = detected.filter((c) => !hiddenCountries.includes(c));
  const byHand = visited.filter((c) => !fromTrips.includes(c));
  const hiddenShown = detected.filter((c) => hiddenCountries.includes(c));
  const matches = searchCountries(countryQuery).filter((c) => !visited.includes(c.code) && !fromTrips.includes(c.code));
  const city = homeCityPlace(homeCity);
  const cityAirports = cityAirportCodes(city).filter((c) => airportByCode(c));
  const tripCovers = useMemo(() => [...new Set(myTrips.map((t) => t.coverUrl).filter((u): u is string => !!u))].slice(0, 8), [myTrips]);
  const wide = width >= 960;
  const [showCoverLibrary, setShowCoverLibrary] = useState(false);
  const coverLibrary = useMemo(() => {
    // Your home city and dream places first, then well-known cities with a hand-picked photo.
    const keys = [homeCity, ...dreams].map((t) => cityKeyOf(t)).filter((k): k is string => !!k);
    const seen = new Set<string>();
    return [...keys, ...LIBRARY_CITIES]
      .filter((k) => CITY_COVERS[k] && !seen.has(k) && seen.add(k))
      .slice(0, 12)
      .map((k) => ({ key: k, url: curatedCover(k)!.url }));
  }, [homeCity, dreams]);

  const toggleStyle = (s: string) =>
    setStyles((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : cur.length >= MAX_STYLES ? cur : [...cur, s]));
  const addDream = (label: string) => {
    const d = label.trim().slice(0, LIMITS.dream);
    if (d && !dreams.some((x) => x.toLowerCase() === d.toLowerCase()) && dreams.length < MAX_DREAMS) setDreams([...dreams, d]);
  };
  const addCountry = (code: string) => {
    setVisited((cur) => (cur.includes(code) ? cur : [...cur, code]));
    setHiddenCountries((cur) => cur.filter((c) => c !== code));
    setCountryQuery('');
  };
  const pickCity = (text: string, place?: ReturnType<typeof homeCityPlace>) => {
    setHomeCity(text);
    // Picking a city switches the airport to the city's main one, unless yours is already in that city.
    // You can still pick any other airport afterwards (people in Santa Barbara often fly from LAX).
    const codes = cityAirportCodes(place).filter((c) => airportByCode(c));
    if (place && codes.length && !codes.includes(airport.trim().toUpperCase())) setAirport(codes[0]);
  };

  const upload = async (kind: 'avatar' | 'cover') => {
    setError(null);
    setUploading(kind);
    try {
      const url = await pickAndUploadPhoto(kind === 'avatar' ? 'avatars' : 'covers');
      if (url && kind === 'avatar') {
        setAvatarUrl(url);
        setShowLibrary(false);
      }
      if (url && kind === 'cover') setCoverUrl(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(null);
    }
  };

  const save = async () => {
    setError(null);
    if (!first.trim()) return setError('Add your first name.');
    if (usernameStatus === 'invalid' || usernameStatus === 'taken') return setError('Pick a different username.');
    if (usernameStatus === 'checking') return setError('Still checking that username. Try again in a moment.');
    // Older free-typed home cities stay as they are until you change them.
    if (homeCity.trim() && !city && homeCity.trim() !== (user.homeCity ?? '').trim()) {
      return setError('Pick your home city from the list (or the nearest big city).');
    }
    const code = airport.trim() ? normalizeAirport(airport) : '';
    if (code === undefined || (code && !airportByCode(code))) return setError('Pick your home airport from the list.');
    setSaving(true);
    try {
      await updateProfile({
        name: joinName(first, last),
        firstName: first,
        lastName: last,
        username,
        homeCity: homeCity.trim(),
        homeAirport: code,
        bio: bio.slice(0, BIO_MAX),
        instagram,
        avatarUrl,
        profileCoverUrl: coverUrl,
        travelStyles: styles_,
        dreamDestinations: dreams,
        countriesVisited: visited.filter((c) => !hiddenCountries.includes(c)),
        countriesHidden: hiddenCountries,
        profileVisibility: visibility,
        showUpcomingTrips: showUpcoming,
        ...(showRank !== !!user.showRank ? { showRank } : {}),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }];
  const draft: PreviewUser = {
    id: user.id,
    name: joinName(first, last) || user.name,
    username: usernameStatus === 'ok' ? username : '',
    avatarUrl,
    coverUrl: coverUrl || tripCovers[0] || '',
    homeCity: city?.name ?? (homeCity.trim() === (user.homeCity ?? '').trim() ? homeCity.trim() : ''),
    homeAirport: airportByCode(airport) ? airport.toUpperCase() : '',
    bio,
    instagram,
    styles: styles_,
    rank: showRank ? badges : undefined,
  };

  const form = (
    <View style={styles.form}>
      <Section title="You">
        <View style={styles.photoRow}>
          <Avatar user={{ id: user.id, name: draft.name, avatarUrl }} size={88} />
          <View style={{ gap: Spacing.two, flexShrink: 1, minWidth: 0 }}>
            <Pressable onPress={() => upload('avatar')} disabled={!!uploading} hitSlop={8}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {uploading === 'avatar' ? 'Uploading…' : avatarUrl && !isLibraryAvatar(avatarUrl) ? 'Upload a different photo' : 'Upload your own photo'}
              </ThemedText>
            </Pressable>
            <Pressable onPress={() => setShowLibrary((v) => !v)} hitSlop={8}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {showLibrary ? 'Hide picture library' : 'Choose from our library'}
              </ThemedText>
            </Pressable>
            {avatarUrl ? <CardAction label="Use the default picture" onPress={() => setAvatarUrl('')} /> : null}
            <Pressable onPress={() => router.push('/settings/customize')} hitSlop={8} accessibilityRole="link">
              <ThemedText type="smallBold" style={{ color: Accent }}>
                ✨ Customize profile: rings, titles, badges →
              </ThemedText>
            </Pressable>
          </View>
        </View>
        {showLibrary ? <AvatarLibrary value={avatarUrl} onPick={setAvatarUrl} report={badges} /> : null}
        <Row>
          <Field label="First name" value={first} onChangeText={setFirst} autoComplete="given-name" maxLength={LIMITS.firstName} />
          <Field label="Last name" value={last} onChangeText={setLast} autoComplete="family-name" maxLength={LIMITS.lastName} />
        </Row>
        <UsernameField userId={user.id} current={user.username || ''} value={username} onChange={setUsername} suggested={suggested} onStatus={onUsernameStatus} />
      </Section>

      <Section title="Home" hint="Picked from our own lists, so trips, flights and city pages know exactly where you mean.">
        <Row style={{ alignItems: 'flex-start' }}>
          <HomeCityField value={homeCity} onChange={pickCity} />
          <View style={{ flexGrow: 1, flexBasis: 0, minWidth: 200, gap: Spacing.one }}>
            <AirportField
              label="Home airport"
              value={airport}
              onChange={(v) => setAirport(v)}
              placeholder="Search by city, name or code"
              style={{ flexBasis: 'auto', flexGrow: 0 }}
            />
            {cityAirports.length > 1 || (cityAirports.length === 1 && airport.toUpperCase() !== cityAirports[0]) ? (
              <View style={[styles.wrap, { alignItems: 'baseline' }]}>
                <ThemedText type="small" themeColor="textSecondary">
                  In {city?.name}:
                </ThemedText>
                {cityAirports.slice(0, 4).map((c) => (
                  <Pressable key={c} onPress={() => setAirport(c)} hitSlop={4} accessibilityLabel={`Use ${c}`}>
                    <ThemedText type="small" style={{ color: airport.toUpperCase() === c ? theme.text : Accent }}>
                      {airport.toUpperCase() === c ? `✓ ${c}` : c}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        </Row>
      </Section>

      <Section title="About you">
        <View style={styles.block}>
          <Row style={{ justifyContent: 'space-between' }}>
            <ThemedText type="smallBold">Bio</ThemedText>
            <CharCount value={bio} max={BIO_MAX} />
          </Row>
          <TextInput
            value={bio}
            onChangeText={(t) => setBio(t.slice(0, BIO_MAX))}
            maxLength={BIO_MAX}
            placeholder="Chasing waves and street food. Always planning the next one."
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[inputStyle, { minHeight: 80, textAlignVertical: 'top' }]}
          />
        </View>
        <View style={[styles.block, { maxWidth: 360 }]}>
          <Row style={{ justifyContent: 'space-between' }}>
            <ThemedText type="smallBold">Instagram</ThemedText>
            <CharCount value={instagram} max={LIMITS.instagram} />
          </Row>
          <View style={[styles.prefixBox, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
            <ThemedText themeColor="textSecondary">@</ThemedText>
            <TextInput
              value={instagram}
              onChangeText={(t) => setInstagram(cleanInstagram(t))}
              placeholder="yourname"
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={LIMITS.instagram}
              style={[styles.prefixInput, { color: theme.text }]}
              accessibilityLabel="Instagram username"
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Optional. Shows as a small link on your profile.
          </ThemedText>
        </View>
      </Section>

      <Section title="Cover photo" hint={coverUrl ? undefined : 'Made from your trip photos until you choose one.'}>
        <View style={styles.wrap}>
          <CoverTile selected={!coverUrl} onPress={() => setCoverUrl('')} label="From my trips">
            <LinearGradient colors={coverGradient(user.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            {tripCovers[0] ? <Image source={{ uri: tripCovers[0] }} style={[StyleSheet.absoluteFill, { opacity: 0.55 }]} contentFit="cover" /> : null}
          </CoverTile>
          {tripCovers.map((u) => (
            <CoverTile key={u} selected={coverUrl === u} onPress={() => setCoverUrl(u)}>
              <Image source={{ uri: u }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
            </CoverTile>
          ))}
          {coverUrl && !tripCovers.includes(coverUrl) && !(showCoverLibrary && coverLibrary.some((c) => c.url === coverUrl)) ? (
            <CoverTile selected onPress={() => undefined}>
              <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            </CoverTile>
          ) : null}
        </View>
        <Row style={{ gap: Spacing.four }}>
          <CardAction label={uploading === 'cover' ? 'Uploading…' : 'Upload a cover photo'} onPress={() => !uploading && upload('cover')} />
          <CardAction label={showCoverLibrary ? 'Hide photo library' : 'Choose from our library'} onPress={() => setShowCoverLibrary((v) => !v)} />
        </Row>
        {showCoverLibrary ? (
          <View style={styles.wrap}>
            {coverLibrary.map((c) => (
              <CoverTile key={c.key} selected={coverUrl === c.url} onPress={() => setCoverUrl(c.url)} label={titleCase(c.key)}>
                <Image source={{ uri: c.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
              </CoverTile>
            ))}
          </View>
        ) : null}
      </Section>

      <Section title="Travel style" hint={`Pick up to ${MAX_STYLES}.`}>
        <View style={styles.wrap}>
          {TRAVEL_STYLES.map((s) => (
            <Chip key={s} label={s} selected={styles_.includes(s)} onPress={() => toggleStyle(s)} />
          ))}
        </View>
      </Section>

      <Section title="Dream destinations" hint={`Up to ${MAX_DREAMS}. Search our places so they match city pages and trips.`}>
        <DreamField taken={dreams} onAdd={addDream} disabled={dreams.length >= MAX_DREAMS} />
        {dreams.length ? (
          <View style={styles.wrap}>
            {dreams.map((d) => (
              <Chip key={d} label={`${d}  ×`} onPress={() => setDreams(dreams.filter((x) => x !== d))} />
            ))}
          </View>
        ) : null}
      </Section>

      <Section title="Countries you’ve been to">
        <ThemedText type="small" themeColor="textSecondary">
          Countries from trips that have ended fill in on their own. Add any others by hand. If one from a trip isn’t
          right, tap it to hide it: it won’t count on your map, numbers or badges.
        </ThemedText>
        {fromTrips.length > 0 && (
          <>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.countryHead}>
              From your trips
            </ThemedText>
            <View style={styles.wrap}>
              {fromTrips.map((code) => (
                <Chip
                  key={code}
                  label={`${flag(code)} ${countryByCode(code)?.name ?? code}  ×`}
                  selected
                  onPress={() => {
                    setHiddenCountries((cur) => [...cur, code]);
                    setVisited((cur) => cur.filter((x) => x !== code));
                  }}
                />
              ))}
            </View>
          </>
        )}
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.countryHead}>
          Added by you
        </ThemedText>
        {byHand.length ? (
          <View style={styles.wrap}>
            {byHand.map((code) => (
              <Chip
                key={code}
                label={`${flag(code)} ${countryByCode(code)?.name ?? code}  ×`}
                selected
                onPress={() => setVisited(visited.filter((x) => x !== code))}
              />
            ))}
          </View>
        ) : null}
        <TextInput
          value={countryQuery}
          onChangeText={setCountryQuery}
          onSubmitEditing={() => matches[0] && addCountry(matches[0].code)}
          placeholder="Search countries to add"
          placeholderTextColor={theme.textSecondary}
          style={inputStyle}
        />
        {matches.length > 0 && (
          <View style={styles.wrap}>
            {matches.map((c) => (
              <Chip key={c.code} label={`+ ${flag(c.code)} ${c.name}`} onPress={() => addCountry(c.code)} />
            ))}
          </View>
        )}
        {hiddenShown.length > 0 && (
          <>
            <ThemedText type="smallBold" themeColor="textSecondary" style={styles.countryHead}>
              Hidden (not counted)
            </ThemedText>
            <View style={styles.wrap}>
              {hiddenShown.map((code) => (
                <Chip
                  key={code}
                  label={`↺ ${flag(code)} ${countryByCode(code)?.name ?? code}`}
                  onPress={() => setHiddenCountries((cur) => cur.filter((x) => x !== code))}
                />
              ))}
            </View>
          </>
        )}
      </Section>

      <Section title="Who can see your profile">
        <ProfilePrivacyFields
          visibility={visibility}
          onVisibility={setVisibility}
          showUpcoming={showUpcoming}
          onShowUpcoming={setShowUpcoming}
          showRank={showRank}
          onShowRank={setShowRank}
          rankLabel={badges ? `${badges.rank.name} · Level ${badges.rank.level}` : undefined}
        />
      </Section>

      <ErrorText message={error} />
      <Row style={{ alignItems: 'center', gap: Spacing.four }}>
        <Button label={saving ? 'Saving…' : 'Save profile'} onPress={save} disabled={saving || !!uploading} />
        {saved ? (
          <ThemedText type="small" style={{ color: Accent }}>
            Saved ✓
          </ThemedText>
        ) : null}
        <CardAction label="View your profile" onPress={() => router.push('/account')} />
      </Row>
    </View>
  );

  return (
    <SettingsShell tab="profile" intro="How you show up to other travellers, and who can see it. Private details like nationality live in Travel info.">
      {wide ? (
        <View style={styles.columns}>
          {form}
          <View style={styles.side}>
            <ProfilePreview user={draft} />
          </View>
        </View>
      ) : (
        <>
          <ProfilePreview user={draft} />
          {form}
        </>
      )}
    </SettingsShell>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { borderTopColor: theme.backgroundSelected }]}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {title}
        </ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function CoverTile({ selected, onPress, label, children }: { selected: boolean; onPress: () => void; label?: string; children: ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label ?? 'Trip photo'}
      style={[styles.tile, { borderColor: selected ? Accent : 'transparent' }]}>
      <View style={styles.tileInner}>
        {children}
        {label ? (
          <View style={styles.tileLabel}>
            <ThemedText type="small" style={{ color: '#fff', fontSize: 12 }}>
              {label}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

type PreviewUser = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  coverUrl: string;
  homeCity: string;
  homeAirport: string;
  bio: string;
  instagram: string;
  styles: string[];
  /** Set when "Show my rank" is on. */
  rank?: BadgeReport;
};

/** The top of your profile as others will see it, updating as you type. */
function ProfilePreview({ user }: { user: PreviewUser }) {
  const theme = useTheme();
  const home = [user.homeCity, user.homeAirport ? `flies from ${user.homeAirport}` : ''].filter(Boolean).join(' · ');
  const airport = airportByCode(user.homeAirport);
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary">
        How others see you
      </ThemedText>
      <View style={[styles.preview, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        <View style={styles.previewBanner}>
          <LinearGradient colors={coverGradient(user.id)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          {user.coverUrl ? <Image source={{ uri: user.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        </View>
        <View style={styles.previewBody}>
          <View style={[styles.previewAvatar, { borderColor: theme.background }]}>
            <Avatar user={{ id: user.id, name: user.name, avatarUrl: user.avatarUrl }} size={72} />
            {user.rank ? (
              <View style={{ position: 'absolute', right: -4, bottom: -4 }} pointerEvents="none">
                <RankEmblem level={user.rank.rank.level} tier={user.rank.rank.tier} size={24} />
              </View>
            ) : null}
          </View>
          <ThemedText type="smallBold" style={{ fontSize: 20, lineHeight: 26 }} numberOfLines={1}>
            {user.name}
          </ThemedText>
          {user.username ? (
            <ThemedText type="small" themeColor="textSecondary">
              @{user.username}
            </ThemedText>
          ) : null}
          {user.rank ? <RankPill report={user.rank} /> : null}
          {home ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              📍 {home}
            </ThemedText>
          ) : null}
          {user.bio.trim() ? <ThemedText style={{ fontSize: 15, lineHeight: 21 }}>{user.bio}</ThemedText> : null}
          {user.styles.length ? (
            <View style={[styles.wrap, { gap: 6 }]}>
              {user.styles.map((s) => (
                <View key={s} style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText type="small" style={{ fontSize: 13 }}>
                    {s}
                  </ThemedText>
                </View>
              ))}
            </View>
          ) : null}
          {user.instagram ? (
            <ThemedText type="small" style={{ color: Accent }}>
              Instagram @{user.instagram}
            </ThemedText>
          ) : null}
        </View>
      </View>
      {airport ? (
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          Flight deals and lounges start from {airportLabel(airport)}.
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  countryHead: { textTransform: 'uppercase', letterSpacing: 0.8, fontSize: 11, marginTop: Spacing.one },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: Spacing.two },
  columns: { flexDirection: 'row', gap: Spacing.six, alignItems: 'flex-start' },
  form: { flex: 1, gap: Spacing.four, minWidth: 0 },
  side: { width: 340, position: 'sticky' as 'relative', top: Spacing.four } as object,
  section: { gap: Spacing.three, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: Spacing.four },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  block: { gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  prefixBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, gap: 2 },
  prefixInput: { flex: 1, paddingVertical: Spacing.two, fontSize: 16, outlineStyle: 'none' } as object,
  tile: { borderWidth: 2, borderRadius: 12, padding: 2 },
  tileInner: { width: 112, height: 64, borderRadius: 9, overflow: 'hidden', justifyContent: 'flex-end' },
  tileLabel: { paddingHorizontal: 6, paddingVertical: 3, backgroundColor: 'rgba(0,0,0,0.35)' },
  preview: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  previewBanner: { height: 110, overflow: 'hidden' },
  previewBody: { paddingHorizontal: Spacing.four, paddingBottom: Spacing.four, gap: Spacing.one + 2 },
  previewAvatar: { marginTop: -40, alignSelf: 'flex-start', borderWidth: 4, borderRadius: 999, marginBottom: Spacing.one },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
});

