import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { AvatarLibrary } from '@/components/avatar-library';
import { ThemedText } from '@/components/themed-text';
import { CardAction } from '@/components/trip-card';
import { Button, CharCount, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadItemsFor, loadMyTrips, savePreferences, updateProfile } from '@/lib/api';
import { COMMON_CURRENCIES } from '@/lib/budget';
import { getPrefs, localeDefaults, type Prefs } from '@/lib/prefs';
import { countryByCode, flag, searchCountries } from '@/lib/countries';
import { isLibraryAvatar } from '@/lib/avatars';
import { pickAndUploadPhoto } from '@/lib/photos';
import { LIMITS } from '@/lib/limits';
import { BIO_MAX, countriesFromTrips, MAX_DREAMS, MAX_STYLES, normalizeAirport, TRAVEL_STYLES } from '@/lib/profile';
import { getState, selectAuthReady, selectCurrentUser, selectMyTrips, useStore, type State } from '@/lib/store';
import type { User } from '@/lib/types';

const selectMyItems = (s: State) => {
  const ids = new Set(selectMyTrips(s).map((t) => t.id));
  return s.items.filter((i) => ids.has(i.tripId));
};

export default function EditProfileScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <Editor user={user} />;
}

function Editor({ user }: { user: User }) {
  const theme = useTheme();
  const myTrips = useStore(selectMyTrips);
  const myItems = useStore(selectMyItems);
  useLoad(async () => {
    await loadMyTrips();
    await loadItemsFor(selectMyTrips(getState()).map((t) => t.id));
  }, user.id);

  const [name, setName] = useState(user.name);
  const [homeCity, setHomeCity] = useState(user.homeCity ?? '');
  const [airport, setAirport] = useState(user.homeAirport ?? '');
  const [bio, setBio] = useState(user.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [styles_, setStyles] = useState<string[]>(user.travelStyles ?? []);
  const [dreams, setDreams] = useState<string[]>(user.dreamDestinations ?? []);
  const [dreamDraft, setDreamDraft] = useState('');
  const [visited, setVisited] = useState<string[]>(user.countriesVisited ?? []);
  const [countryQuery, setCountryQuery] = useState('');
  const [prefs, setPrefsDraft] = useState<Prefs>(getPrefs());
  const [otherCurrency, setOtherCurrency] = useState('');
  const [uploading, setUploading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fromTrips = countriesFromTrips(myTrips, myItems).filter((c) => !visited.includes(c));
  const matches = searchCountries(countryQuery).filter((c) => !visited.includes(c.code));

  const toggleStyle = (s: string) =>
    setStyles((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : cur.length >= MAX_STYLES ? cur : [...cur, s]));
  const addDream = () => {
    const d = dreamDraft.trim();
    if (d && !dreams.some((x) => x.toLowerCase() === d.toLowerCase()) && dreams.length < MAX_DREAMS) setDreams([...dreams, d]);
    setDreamDraft('');
  };
  const addCountry = (code: string) => {
    setVisited((cur) => (cur.includes(code) ? cur : [...cur, code]));
    setCountryQuery('');
  };

  const changePhoto = async () => {
    setError(null);
    setUploading(true);
    try {
      const url = await pickAndUploadPhoto('avatars');
      if (url) {
        setAvatarUrl(url);
        setShowLibrary(false);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setError(null);
    if (!name.trim()) return setError('Add your name.');
    const code = airport.trim() ? normalizeAirport(airport) : '';
    if (code === undefined) return setError('Home airport should be a 3-letter code, like LAX or LHR.');
    setSaving(true);
    try {
      await updateProfile({
        name,
        homeCity,
        homeAirport: code,
        bio: bio.slice(0, BIO_MAX),
        avatarUrl,
        travelStyles: styles_,
        dreamDestinations: dreams,
        countriesVisited: visited,
      });
      await savePreferences(prefs).catch((e) => {
        // The profile itself saved; only the account copy of the preferences needs the SQL update.
        setError((e as Error).message);
        throw e;
      });
      router.replace('/account');
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }];

  return (
    <Screen>
      <ThemedText type="subtitle">Edit profile</ThemedText>

      <View style={styles.photoRow}>
        <Avatar user={{ id: user.id, name: name || user.name, avatarUrl }} size={96} />
        <View style={{ gap: Spacing.two }}>
          <Pressable onPress={changePhoto} disabled={uploading} hitSlop={8}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {uploading ? 'Uploading…' : avatarUrl && !isLibraryAvatar(avatarUrl) ? 'Upload a different photo' : 'Upload your own photo'}
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => setShowLibrary((v) => !v)} hitSlop={8}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              {showLibrary ? 'Hide picture library' : 'Choose from our library'}
            </ThemedText>
          </Pressable>
          {avatarUrl ? <CardAction label="Use the default picture" onPress={() => setAvatarUrl('')} /> : null}
        </View>
      </View>
      {showLibrary ? <AvatarLibrary value={avatarUrl} onPick={setAvatarUrl} /> : null}

      <Row>
        <Field label="Name" value={name} onChangeText={setName} autoComplete="name" maxLength={LIMITS.name} />
      </Row>
      <Row>
        <Field label="Home city" value={homeCity} onChangeText={setHomeCity} placeholder="e.g. Denver" maxLength={LIMITS.homeCity} />
        <Field
          label="Home airport"
          value={airport}
          onChangeText={(t) => setAirport(t.toUpperCase())}
          placeholder="e.g. DEN"
          autoCapitalize="characters"
          maxLength={3}
        />
      </Row>

      <View style={styles.block}>
        <Row style={{ justifyContent: 'space-between' }}>
          <ThemedText type="smallBold">About you</ThemedText>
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

      <View style={styles.block}>
        <ThemedText type="smallBold">Travel style</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Pick up to {MAX_STYLES}.
        </ThemedText>
        <View style={styles.wrap}>
          {TRAVEL_STYLES.map((s) => (
            <Chip key={s} label={s} selected={styles_.includes(s)} onPress={() => toggleStyle(s)} />
          ))}
        </View>
      </View>

      <View style={styles.block}>
        <ThemedText type="smallBold">Dream destinations</ThemedText>
        <Row style={{ alignItems: 'center' }}>
          <TextInput
            value={dreamDraft}
            onChangeText={setDreamDraft}
            onSubmitEditing={addDream}
            maxLength={LIMITS.dream}
            placeholder="e.g. Patagonia, Kyoto in spring, Northern lights"
            placeholderTextColor={theme.textSecondary}
            returnKeyType="done"
            style={[inputStyle, { flex: 1, minWidth: 200 }]}
          />
          <Button label="Add" variant="secondary" onPress={addDream} disabled={!dreamDraft.trim()} />
        </Row>
        <View style={styles.wrap}>
          {dreams.map((d) => (
            <Chip key={d} label={`${d}  ×`} onPress={() => setDreams(dreams.filter((x) => x !== d))} />
          ))}
        </View>
      </View>

      <View style={styles.block}>
        <ThemedText type="smallBold">Countries you&apos;ve been to</ThemedText>
        {fromTrips.length > 0 && (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              From your trips:
            </ThemedText>
            <View style={styles.wrap}>
              {fromTrips.map((code) => (
                <Chip key={code} label={`+ ${flag(code)} ${countryByCode(code)?.name ?? code}`} onPress={() => addCountry(code)} />
              ))}
            </View>
          </>
        )}
        <TextInput
          value={countryQuery}
          onChangeText={setCountryQuery}
          onSubmitEditing={() => matches[0] && addCountry(matches[0].code)}
          placeholder="Search countries"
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
        <View style={styles.wrap}>
          {visited.map((code) => (
            <Chip
              key={code}
              label={`${flag(code)} ${countryByCode(code)?.name ?? code}  ×`}
              selected
              onPress={() => setVisited(visited.filter((x) => x !== code))}
            />
          ))}
        </View>
      </View>

      <View style={[styles.block, styles.prefs, { borderColor: theme.backgroundSelected }]}>
        <ThemedText type="smallBold">Preferences</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          How times, dates, distances and prices are shown to you. Starts from your device&apos;s settings.
        </ThemedText>
        <PrefRow label="Time">
          <Chip label="1:30 PM" selected={prefs.timeFormat === '12h'} onPress={() => setPrefsDraft({ ...prefs, timeFormat: '12h' })} />
          <Chip label="13:30" selected={prefs.timeFormat === '24h'} onPress={() => setPrefsDraft({ ...prefs, timeFormat: '24h' })} />
        </PrefRow>
        <PrefRow label="Date">
          <Chip label="Fri, Apr 2" selected={prefs.dateOrder === 'md'} onPress={() => setPrefsDraft({ ...prefs, dateOrder: 'md' })} />
          <Chip label="Fri, 2 Apr" selected={prefs.dateOrder === 'dm'} onPress={() => setPrefsDraft({ ...prefs, dateOrder: 'dm' })} />
        </PrefRow>
        <PrefRow label="Distance">
          <Chip label="Miles" selected={prefs.distance === 'mi'} onPress={() => setPrefsDraft({ ...prefs, distance: 'mi' })} />
          <Chip label="Kilometres" selected={prefs.distance === 'km'} onPress={() => setPrefsDraft({ ...prefs, distance: 'km' })} />
        </PrefRow>
        <PrefRow label="Currency">
          {[...new Set([prefs.currency, ...COMMON_CURRENCIES])].map((c) => (
            <Chip key={c} label={c} selected={prefs.currency === c} onPress={() => setPrefsDraft({ ...prefs, currency: c })} />
          ))}
          <TextInput
            value={otherCurrency}
            onChangeText={(t) => {
              setOtherCurrency(t.toUpperCase());
              if (/^[A-Za-z]{3}$/.test(t.trim())) setPrefsDraft({ ...prefs, currency: t.trim().toUpperCase() });
            }}
            placeholder="Other"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="characters"
            maxLength={3}
            style={[inputStyle, { width: 80, paddingVertical: 4 }]}
          />
        </PrefRow>
        <CardAction label="Use my device's settings" onPress={() => setPrefsDraft(localeDefaults())} />
      </View>

      <ErrorText message={error} />
      <Row style={{ alignItems: 'center', gap: Spacing.four }}>
        <Button label={saving ? 'Saving…' : 'Save profile'} onPress={save} disabled={saving || uploading} />
        <CardAction label="Cancel" onPress={() => router.replace('/account')} />
      </Row>
    </Screen>
  );
}

function PrefRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.prefRow}>
      <ThemedText type="small" themeColor="textSecondary" style={{ width: 76 }}>
        {label}
      </ThemedText>
      <View style={[styles.wrap, { flex: 1, alignItems: 'center' }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  prefs: { borderTopWidth: 1, paddingTop: Spacing.three, marginTop: Spacing.two, gap: Spacing.three },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  block: { gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
});
