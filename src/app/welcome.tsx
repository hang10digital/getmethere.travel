import { LinearGradient } from 'expo-linear-gradient';
import { Link, Redirect, router, useLocalSearchParams, type Href } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AirportField } from '@/components/airport-field';
import { Avatar } from '@/components/avatar';
import { DreamField } from '@/components/dream-field';
import { FamilyEditor } from '@/components/family-editor';
import { NationalityField } from '@/components/nationality-field';
import { cityAirportCodes, HomeCityField, homeCityPlace } from '@/components/home-city-field';
import { Image } from '@/components/image';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, useChipStyle } from '@/components/ui';
import { Accent, AccentTint, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { saveWelcome, updateProfile } from '@/lib/api';
import { ILLUSTRATIONS, isLibraryAvatar, SKINS, skinUnlocked } from '@/lib/avatars';
import { curatedCover } from '@/lib/city-photos';
import { cityKeyOf, citySlug } from '@/lib/discover';
import { airportByCode, airportLabel } from '@/lib/flight-times';
import { resolvePlace } from '@/lib/geo';
import { LIMITS } from '@/lib/limits';
import { usePageMeta } from '@/lib/page-meta';
import { pickAndUploadPhoto } from '@/lib/photos';
import { MAX_DREAMS, MAX_STYLES, nameParts, TRAVEL_STYLES } from '@/lib/profile';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';
import { DREAM_TILES, STYLE_EMOJI, stepsFilled, WELCOME_STEPS, type WelcomeStep } from '@/lib/welcome';
import '@/lib/geo-now';

const titleCase = (k: string) => k.replace(/\b\w/g, (c) => c.toUpperCase());

/** Only paths on this site: where they were when the welcome opened (Carry on where you were). */
const safeNext = (n?: string) => (n && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/welcome') ? n : null);

export default function WelcomeScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  usePageMeta({ title: 'Welcome' });
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return <Welcome user={user} />;
}

type Phase = WelcomeStep | 'done';

/**
 * The first-run welcome: home, dream places, travel style and a picture, one quick screen each, then a clear
 * next step. Not a tutorial and not a settings form: big tap targets, photos of real places, Skip always
 * there. Every step saves to the same profile columns Edit profile uses, so nothing is asked twice.
 */
function Welcome({ user }: { user: User }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const params = useLocalSearchParams<{ next?: string; step?: string }>();
  const next = safeNext(params.next);
  const filled = stepsFilled(user);
  // Resuming starts at the first step with nothing in it.
  const [phase, setPhase] = useState<Phase>(() => {
    const asked = WELCOME_STEPS.find((s) => s === params.step);
    return asked ?? WELCOME_STEPS.find((s) => !filled[s]) ?? 'home';
  });
  const first = nameParts(user).first;

  const [homeCity, setHomeCity] = useState(user.homeCity ?? '');
  const [airport, setAirport] = useState(user.homeAirport ?? '');
  const [otherAirport, setOtherAirport] = useState(false);
  const [dreams, setDreams] = useState<string[]>(user.dreamDestinations ?? []);
  const [styles_, setStyles] = useState<string[]>(user.travelStyles ?? []);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const city = homeCityPlace(homeCity);
  const index = phase === 'done' ? WELCOME_STEPS.length : WELCOME_STEPS.indexOf(phase);

  const pickCity = (text: string, place?: ReturnType<typeof homeCityPlace>) => {
    setHomeCity(text);
    const codes = cityAirportCodes(place).filter((c) => airportByCode(c));
    if (place && codes.length && !codes.includes(airport.trim().toUpperCase())) setAirport(codes[0]);
  };
  const addDream = (label: string) => {
    const d = label.trim().slice(0, LIMITS.dream);
    if (d && !dreams.some((x) => x.toLowerCase() === d.toLowerCase()) && dreams.length < MAX_DREAMS) setDreams((cur) => [...cur, d]);
  };
  const toggleStyle = (s: string) => setStyles((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : cur.length >= MAX_STYLES ? cur : [...cur, s]));

  /** Saves what this step changed (only that), then moves on. A failed save never traps anyone here. */
  const saveStep = async (): Promise<boolean> => {
    setError(null);
    try {
      if (phase === 'home') {
        const code = airport.trim().toUpperCase();
        const patch: { homeCity?: string; homeAirport?: string } = {};
        if (city && homeCity.trim() !== (user.homeCity ?? '')) patch.homeCity = homeCity.trim();
        if (airportByCode(code) && code !== (user.homeAirport ?? '')) patch.homeAirport = code;
        if (homeCity.trim() && !city && !patch.homeAirport) {
          setError('Pick your city from the list, or the nearest big one.');
          return false;
        }
        if (Object.keys(patch).length) await updateProfile(patch);
      }
      if (phase === 'dreams' && JSON.stringify(dreams) !== JSON.stringify(user.dreamDestinations ?? [])) await updateProfile({ dreamDestinations: dreams });
      if (phase === 'style' && JSON.stringify(styles_) !== JSON.stringify(user.travelStyles ?? [])) await updateProfile({ travelStyles: styles_ });
      if (phase === 'photo' && avatarUrl !== (user.avatarUrl ?? '')) await updateProfile({ avatarUrl });
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  const goOn = async () => {
    if (phase === 'done') return;
    setSaving(true);
    const ok = await saveStep();
    setSaving(false);
    if (!ok) return;
    const n = WELCOME_STEPS[index + 1];
    if (n) setPhase(n);
    else {
      setPhase('done');
      void saveWelcome('done');
    }
  };
  const back = () => {
    setError(null);
    if (index > 0) setPhase(WELCOME_STEPS[index - 1]);
  };
  const skip = () => {
    void saveWelcome('skipped');
    router.replace((next ?? '/') as Href);
  };

  const upload = async () => {
    setError(null);
    setUploading(true);
    try {
      const url = await pickAndUploadPhoto('avatars');
      if (url) setAvatarUrl(url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  // Nothing entered on this step: the button says so and steps back from green.
  const empty = phase === 'home' ? !city && !airport.trim() : phase === 'dreams' ? !dreams.length : phase === 'style' ? !styles_.length : phase === 'you' ? false : !avatarUrl;
  const continueLabel = saving
    ? 'Saving…'
    : phase === 'home'
      ? city || airport
        ? 'Continue'
        : 'Skip this one'
      : phase === 'dreams'
        ? dreams.length
          ? `Continue with ${dreams.length}`
          : 'Skip this one'
        : phase === 'style'
          ? styles_.length
            ? 'Continue'
            : 'Skip this one'
          : phase === 'you'
            ? 'Continue'
            : avatarUrl
              ? 'Looks good'
              : 'Maybe later';

  return (
    <ThemedView style={{ flex: 1 }}>
      {/* Top: back, progress, skip. The site header and Ask bubble stay out of the way on this page. */}
      <View style={[s.top, { borderBottomColor: theme.backgroundSelected }]}>
        <View style={[s.topInner, { maxWidth: wide ? 720 : undefined }]}>
          <View style={s.topSide}>
            {index > 0 && phase !== 'done' ? (
              <Pressable onPress={back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
                <ThemedText type="smallBold" themeColor="textSecondary">
                  ← Back
                </ThemedText>
              </Pressable>
            ) : wide ? (
              <ThemedText type="smallBold" style={{ fontSize: 15 }}>
                getmethere<ThemedText type="smallBold" style={{ color: Accent, fontSize: 15 }}>.travel</ThemedText>
              </ThemedText>
            ) : null}
          </View>
          <Progress at={index} total={WELCOME_STEPS.length} />
          <View style={[s.topSide, { alignItems: 'flex-end' }]}>
            {phase !== 'done' ? (
              <Pressable onPress={skip} hitSlop={10} accessibilityRole="button" accessibilityLabel="Skip for now">
                <ThemedText type="smallBold" themeColor="textSecondary" numberOfLines={1}>
                  {wide ? 'Skip for now' : 'Skip'}
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: Spacing.six }]} keyboardShouldPersistTaps="handled">
        <View style={[s.col, { maxWidth: wide ? 720 : undefined }]}>
          {phase === 'home' ? (
            <Step
              kicker={`Welcome${first ? `, ${first}` : ''} 👋`}
              title="Where’s home?"
              sub="We’ll show flight deals, weekend ideas and trips that start from your airport.">
              {/* Both fields are made for a row (flexBasis 0), so each sits in one here. */}
              <View style={{ flexDirection: 'row' }}>
                <HomeCityField value={homeCity} onChange={pickCity} />
              </View>
              {city ? <HomePhoto name={city.name} detail={city.detail.replace(/^City · /, '')} /> : null}
              <AirportPick city={city} airport={airport} setAirport={setAirport} other={otherAirport} setOther={setOtherAirport} />
            </Step>
          ) : null}

          {phase === 'dreams' ? (
            <Step title="Where are you dreaming of going?" sub="Tap a few. We’ll keep an eye out for deals, guides and trips there.">
              {/* Search first, so anywhere in the world is one tap away; the tiles are ideas. */}
              <View style={{ gap: Spacing.two }}>
                <DreamField taken={dreams} onAdd={addDream} disabled={dreams.length >= MAX_DREAMS} placeholder="🔍  Search any city, region or country" />
                <OwnDreams dreams={dreams} setDreams={setDreams} />
              </View>
              <DreamTiles dreams={dreams} setDreams={setDreams} home={city?.name} wide={wide} />
            </Step>
          ) : null}

          {phase === 'style' ? (
            <Step title="How do you like to travel?" sub={`Pick up to ${MAX_STYLES}. It shapes the ideas you see and the trips AI drafts for you.`}>
              <View style={s.wrap}>
                {TRAVEL_STYLES.map((st) => (
                  <BigChip key={st} label={st} emoji={STYLE_EMOJI[st]} selected={styles_.includes(st)} onPress={() => toggleStyle(st)} disabled={!styles_.includes(st) && styles_.length >= MAX_STYLES} />
                ))}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {styles_.length ? `${styles_.length} of ${MAX_STYLES} picked` : 'Nothing picked yet'}
              </ThemedText>
            </Step>
          ) : null}

          {phase === 'you' ? (
            <Step title="A bit more about you" sub="Both optional and private: only you see them. They make trip checks, visa alerts and AI drafts fit you.">
              <View style={[s.panel, { borderColor: theme.backgroundSelected }]}>
                <View style={{ gap: 2 }}>
                  <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                    🛂 Your passport
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    We’ll tell you when a trip needs a visa, an e-visa or an ETA, and by when to apply.
                  </ThemedText>
                </View>
                <NationalityField compact />
              </View>
              <View style={[s.panel, { borderColor: theme.backgroundSelected }]}>
                <View style={{ gap: 2 }}>
                  <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                    👨‍👩‍👧 Who you travel with
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Kids, a grown-up who isn’t on getmethere, or a pet. Add them to any trip in one tap, and AI plans around them.
                  </ThemedText>
                </View>
                <FamilyEditor userId={user.id} />
              </View>
            </Step>
          ) : null}

          {phase === 'photo' ? (
            <Step title="Add a face to your trips" sub="Travel friends see it on shared trips and in chat. Pick a drawing or use your own photo.">
              <View style={s.photoRow}>
                <Avatar user={{ id: user.id, name: user.name, avatarUrl }} size={96} />
                <View style={{ gap: Spacing.two, flexShrink: 1 }}>
                  <Pressable onPress={upload} disabled={uploading} hitSlop={8} accessibilityRole="button">
                    <ThemedText type="smallBold" style={{ color: Accent }}>
                      {uploading ? 'Uploading…' : avatarUrl && !isLibraryAvatar(avatarUrl) ? 'Upload a different photo' : 'Upload your own photo'}
                    </ThemedText>
                  </Pressable>
                  <ThemedText type="small" themeColor="textSecondary">
                    Or tap one below.
                  </ThemedText>
                </View>
              </View>
              <PictureGrid value={avatarUrl} onPick={setAvatarUrl} />
              <ThemedText type="small" themeColor="textSecondary">
                More travellers unlock as you earn badges. Find them all in Edit profile.
              </ThemedText>
            </Step>
          ) : null}

          {phase === 'done' ? <Done first={first} dreams={dreams} homeAirport={airport} next={next} /> : null}

          <ErrorText message={error} />
        </View>
      </ScrollView>

      {phase !== 'done' ? (
        <View style={[s.bottom, { backgroundColor: theme.background, borderTopColor: theme.backgroundSelected }]}>
          <View style={[s.bottomInner, { maxWidth: wide ? 720 : undefined, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch' }]}>
            {wide ? (
              <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                Step {index + 1} of {WELCOME_STEPS.length} · You can change all of this later in Edit profile.
              </ThemedText>
            ) : null}
            <Button label={continueLabel} variant={empty ? 'secondary' : 'primary'} onPress={goOn} disabled={saving || uploading} block={!wide} style={wide ? { minWidth: 200 } : undefined} />
          </View>
        </View>
      ) : null}
    </ThemedView>
  );
}

function Progress({ at, total }: { at: number; total: number }) {
  const theme = useTheme();
  return (
    <View style={s.progress} accessibilityRole="progressbar" accessibilityLabel={at >= total ? 'All done' : `Step ${at + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[s.seg, { backgroundColor: i < at ? Accent : i === at ? `${Accent}88` : theme.backgroundSelected }]} />
      ))}
    </View>
  );
}

function Step({ kicker, title, sub, children }: { kicker?: string; title: string; sub: string; children: ReactNode }) {
  return (
    <View style={{ gap: Spacing.four }}>
      <View style={{ gap: Spacing.two }}>
        {kicker ? (
          <ThemedText type="smallBold" style={{ color: Accent, fontSize: 15 }}>
            {kicker}
          </ThemedText>
        ) : null}
        <ThemedText style={s.title}>{title}</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ fontSize: 16, lineHeight: 23 }}>
          {sub}
        </ThemedText>
      </View>
      {children}
    </View>
  );
}

/** The city they picked, in its own photo (only cities with a hand-picked one: never a stand-in). */
function HomePhoto({ name, detail }: { name: string; detail: string }) {
  const key = cityKeyOf(name);
  const cover = key ? curatedCover(key) : null;
  if (!cover) return null;
  return (
    <View style={s.homePhoto}>
      <Image source={{ uri: cover.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
      <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} />
      <View style={s.photoText}>
        <ThemedText style={s.photoName}>{name}</ThemedText>
        <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.85)' }}>
          {detail}
        </ThemedText>
      </View>
    </View>
  );
}

/** The city's airports as chips (the main one picked for you), or any airport if you fly from elsewhere. */
function AirportPick({
  city,
  airport,
  setAirport,
  other,
  setOther,
}: {
  city: ReturnType<typeof homeCityPlace>;
  airport: string;
  setAirport: (v: string) => void;
  other: boolean;
  setOther: (v: boolean) => void;
}) {
  const codes = cityAirportCodes(city).filter((c) => airportByCode(c)).slice(0, 4);
  const code = airport.trim().toUpperCase();
  const showField = other || !city || !codes.length || (!!code && !codes.includes(code));
  return (
    <View style={{ gap: Spacing.two }}>
      {codes.length ? <ThemedText type="smallBold">Home airport</ThemedText> : null}
      {codes.length ? (
        <View style={s.wrap}>
          {codes.map((c) => {
            const a = airportByCode(c)!;
            return <BigChip key={c} label={`${c} · ${a.name.replace(/ International Airport| Airport/, '')}`} emoji="✈️" selected={code === c && !other} onPress={() => (setAirport(c), setOther(false))} />;
          })}
          <BigChip label="Another airport" selected={other} onPress={() => setOther(true)} />
        </View>
      ) : null}
      {showField ? (
        <View style={{ flexDirection: 'row' }}>
          <AirportField label={codes.length ? 'Which airport?' : 'Home airport'} value={airport} onChange={setAirport} placeholder="Search by city, name or code" />
        </View>
      ) : null}
      {airportByCode(code) ? (
        <ThemedText type="small" themeColor="textSecondary">
          Flight deals will start from {airportLabel(airportByCode(code)!)}.
        </ThemedText>
      ) : null}
    </View>
  );
}

/** The free traveller drawings and the illustrations, as one simple grid of round pictures. */
function PictureGrid({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const picks = useMemo(() => [...SKINS.filter((sk) => skinUnlocked(sk, undefined)), ...ILLUSTRATIONS].slice(0, 15), []);
  return (
    <View style={s.pics}>
      {picks.map((a) => {
        const on = value === a.id;
        return (
          <Pressable
            key={a.id}
            onPress={() => onPick(a.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={a.label}
            style={({ pressed }) => [s.pic, { borderColor: on ? Accent : 'transparent' }, pressed && { opacity: 0.8 }]}>
            <Image source={a.source} style={s.picImg} contentFit="cover" />
          </Pressable>
        );
      })}
    </View>
  );
}

const dreamLabel = (key: string) => resolvePlace(titleCase(key), { gazetteer: false })?.label ?? titleCase(key);

/** Photo tiles of well-known places: each photo shows the place it names. Tap to add or remove. */
function DreamTiles({ dreams, setDreams, home, wide }: { dreams: string[]; setDreams: (fn: (d: string[]) => string[]) => void; home?: string; wide: boolean }) {
  const tiles = useMemo(
    () =>
      DREAM_TILES.filter((k) => k !== cityKeyOf(home))
        .map((k) => ({ key: k, cover: curatedCover(k), label: dreamLabel(k), country: resolvePlace(titleCase(k), { gazetteer: false })?.country }))
        .filter((t) => t.cover),
    [home],
  );
  const [shown, setShown] = useState(12);
  const isPicked = (key: string) => dreams.some((d) => cityKeyOf(d) === key);
  const toggle = (t: (typeof tiles)[number]) =>
    setDreams((cur) => (cur.some((d) => cityKeyOf(d) === t.key) ? cur.filter((d) => cityKeyOf(d) !== t.key) : cur.length >= MAX_DREAMS ? cur : [...cur, t.label]));
  const cols = wide ? 4 : 3;
  return (
    <View style={{ gap: Spacing.three }}>
    <View style={s.tiles}>
      {tiles.slice(0, shown).map((t) => {
        const picked = isPicked(t.key);
        return (
          <Pressable
            key={t.key}
            onPress={() => toggle(t)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: picked }}
            accessibilityLabel={titleCase(t.key)}
            style={({ pressed }) => [s.tile, { width: `${100 / cols}%` as `${number}%` }, pressed && { opacity: 0.85 }]}>
            <View style={[s.tileInner, { borderColor: picked ? Accent : 'transparent' }]}>
              <Image source={{ uri: t.cover!.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
              <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']} locations={[0.45, 1]} style={StyleSheet.absoluteFill} />
              {picked ? (
                <View style={s.check}>
                  <ThemedText style={{ color: '#fff', fontWeight: '800', fontSize: 14, lineHeight: 16 }}>✓</ThemedText>
                </View>
              ) : null}
              <View style={s.tileText}>
                <ThemedText style={s.tileName} numberOfLines={2}>
                  {titleCase(t.key)}
                </ThemedText>
                {t.country ? (
                  <ThemedText style={s.tileCountry} numberOfLines={1}>
                    {t.country}
                  </ThemedText>
                ) : null}
              </View>
            </View>
          </Pressable>
        );
      })}
    </View>
      {shown < tiles.length ? (
        <Button variant="secondary" label="Show more places" onPress={() => setShown((n) => n + 12)} block={!wide} style={wide ? { alignSelf: 'center' } : undefined} />
      ) : null}
    </View>
  );
}

/** Dreams added by search (not one of the tiles), as chips with × to remove. */
function OwnDreams({ dreams, setDreams }: { dreams: string[]; setDreams: (fn: (d: string[]) => string[]) => void }) {
  const own = dreams.filter((d) => !DREAM_TILES.includes(cityKeyOf(d) ?? ''));
  if (!own.length) return null;
  return (
    <View style={s.wrap}>
      {own.map((d) => (
        <BigChip key={d} label={`${d}  ×`} selected onPress={() => setDreams((cur) => cur.filter((x) => x !== d))} />
      ))}
    </View>
  );
}

/** A bigger Chip (same look: dark when picked) with an emoji, for thumbs. */
function BigChip({ label, emoji, selected, onPress, disabled }: { label: string; emoji?: string; selected: boolean; onPress: () => void; disabled?: boolean }) {
  const look = useChipStyle(selected);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !!disabled }}
      style={({ pressed }) => [StyleSheet.flatten(look.container), s.bigChip, { opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }]}>
      {emoji ? <ThemedText style={{ fontSize: 17, lineHeight: 22 }}>{emoji}</ThemedText> : null}
      <ThemedText style={{ color: look.text, fontWeight: selected ? '600' : '500', fontSize: 15, lineHeight: 20 }}>{label}</ThemedText>
    </Pressable>
  );
}

/**
 * The end: a clear next step. With a dream place: plan it with AI (one primary), or start it yourself, or
 * explore it. Without: start a trip or browse Discover. When they came from somewhere, carry on there.
 */
function Done({ first, dreams, homeAirport, next }: { first: string; dreams: string[]; homeAirport: string; next: string | null }) {
  const theme = useTheme();
  const dream = dreams.find((d) => {
    const k = cityKeyOf(d);
    return !!k && !!curatedCover(k);
  }) ?? dreams[0];
  const key = dream ? cityKeyOf(dream) : null;
  const cover = key ? curatedCover(key) : null;
  const name = dream ? dream.split(',')[0].trim() : '';
  const from = airportByCode(homeAirport.trim().toUpperCase()) ? homeAirport.trim().toUpperCase() : '';
  const aiPrompt = name ? `A week in ${name}${from ? ` flying from ${from}` : ''}` : '';
  const go = (href: string) => router.replace(href as Href);

  return (
    <View style={{ gap: Spacing.five }}>
      <View style={{ gap: Spacing.two }}>
        <ThemedText style={{ fontSize: 40, lineHeight: 48 }}>🎉</ThemedText>
        <ThemedText style={s.title}>You’re all set{first ? `, ${first}` : ''}</ThemedText>
        <ThemedText themeColor="textSecondary" style={{ fontSize: 16, lineHeight: 23 }}>
          Home, deals and ideas now start from what you told us. What would you like to do first?
        </ThemedText>
      </View>

      {next ? (
        <Button label="Carry on where you were" onPress={() => go(next)} block />
      ) : null}

      {dream ? (
        <Pressable
          onPress={() => go(`/trips/ai?q=${encodeURIComponent(aiPrompt)}`)}
          accessibilityRole="button"
          accessibilityLabel={`Plan ${name} with AI`}
          style={({ pressed }) => [s.bigCard, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }, pressed && { opacity: 0.9 }]}>
          <View style={s.bigCardPhoto}>
            {cover ? (
              <Image source={{ uri: cover.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
            ) : (
              <LinearGradient colors={['#0B5D73', '#0E9F8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            )}
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.55)']} style={StyleSheet.absoluteFill} />
            <View style={s.photoText}>
              <ThemedText style={s.photoName}>{name}</ThemedText>
            </View>
          </View>
          <View style={{ padding: Spacing.four, gap: Spacing.three }}>
            <View style={{ gap: 4 }}>
              <ThemedText type="smallBold" style={{ fontSize: 18, lineHeight: 24 }}>
                ✨ Plan {name} with AI
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                A day-by-day first draft in about a minute{from ? `, with real flights from ${from}` : ''}. Change anything, then save it as a trip.
              </ThemedText>
            </View>
            {next ? null : <Button label={`Draft my ${name} trip`} onPress={() => go(`/trips/ai?q=${encodeURIComponent(aiPrompt)}`)} block />}
          </View>
        </Pressable>
      ) : null}

      <View style={[s.list, { borderColor: theme.backgroundSelected }]}>
        <NextRow icon="🧳" title={dream ? `Start a ${name} trip myself` : 'Start my first trip'} line="Add flights, stays and ideas as you go." href={dream ? `/trips/new?to=${encodeURIComponent(name)}` : '/trips/new'} primary={!dream && !next} />
        {key && cover ? <NextRow icon="📍" title={`Explore ${name}`} line="Things to do, where to eat, neighbourhoods and trips." href={`/places/${citySlug(key)}`} /> : null}
        <NextRow icon="🧭" title="Get inspired by other trips" line="Real itineraries from other travellers, ready to copy." href="/world/trips" />
        <NextRow icon="🏠" title="Go to Home" line="Deals from your airport and ideas for you." href="/" last />
      </View>
      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        Change any of this later in{' '}
        <Link href="/settings/profile">
          <ThemedText type="small" style={{ color: Accent }}>
            Edit profile
          </ThemedText>
        </Link>
        .
      </ThemedText>
    </View>
  );
}

function NextRow({ icon, title, line, href, last, primary }: { icon: string; title: string; line: string; href: string; last?: boolean; primary?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.replace(href as Href)}
      accessibilityRole="link"
      style={({ pressed }) => [s.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.backgroundSelected }, primary && { backgroundColor: AccentTint }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <View style={[s.rowIcon, { backgroundColor: theme.backgroundElement }]}>
        <ThemedText style={{ fontSize: 20, lineHeight: 24 }}>{icon}</ThemedText>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {line}
        </ThemedText>
      </View>
      <ThemedText themeColor="textSecondary" style={{ fontSize: 20 }}>
        ›
      </ThemedText>
    </Pressable>
  );
}

const s = StyleSheet.create({
  top: { borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
  topInner: { width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  topSide: { flex: 1, minWidth: 0 },
  progress: { flexDirection: 'row', gap: 6, width: 140 },
  seg: { flex: 1, height: 5, borderRadius: 3 },
  scroll: { paddingHorizontal: Spacing.four, paddingTop: Spacing.five },
  col: { width: '100%', alignSelf: 'center', gap: Spacing.four },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -0.5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  bigChip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.pill },
  homePhoto: { height: 140, borderRadius: 16, overflow: 'hidden', justifyContent: 'flex-end' },
  photoText: { padding: Spacing.three, gap: 2 },
  photoName: { color: '#fff', fontSize: 24, lineHeight: 30, fontWeight: '800' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  tile: { padding: 4 },
  tileInner: { aspectRatio: 0.82, borderRadius: 14, overflow: 'hidden', justifyContent: 'flex-end', borderWidth: 3 },
  tileText: { padding: 8 },
  tileName: { color: '#fff', fontWeight: '800', fontSize: 13, lineHeight: 16, letterSpacing: -0.2 },
  tileCountry: { color: 'rgba(255,255,255,0.85)', fontSize: 12, lineHeight: 15 },
  check: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  panel: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  pics: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pic: { borderWidth: 3, borderRadius: 40, padding: 2 },
  picImg: { width: 62, height: 62, borderRadius: 31 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four },
  bottom: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three },
  bottomInner: { width: '100%', alignSelf: 'center', gap: Spacing.three },
  bigCard: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  bigCardPhoto: { height: 180, justifyContent: 'flex-end' },
  list: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.three },
  rowIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
