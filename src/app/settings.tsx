import { Link, Redirect, router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CardAction } from '@/components/trip-card';
import { Button, Chip, ErrorText, Row, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';
import { handleAvailable, mode, savePreferences, signOut, updateProfile } from '@/lib/api';
import { COMMON_CURRENCIES } from '@/lib/budget';
import { planById } from '@/lib/plans';
import { getPrefs, localeDefaults, type Prefs } from '@/lib/prefs';
import { cleanHandle, handleProblem, profilePath, suggestHandle, VISIBILITY_CHOICES } from '@/lib/profile';
import { siteUrl } from '@/lib/share';
import { resetDemo, selectAuthReady, selectCurrentUser, selectOwnedTripCount, useStore } from '@/lib/store';
import type { ProfileVisibility, User } from '@/lib/types';

/**
 * Account settings, kept apart from the profile itself: your share link and who can see your profile,
 * how times/dates/distances/prices show, and your account (email, plan, sign out).
 */
export default function SettingsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return (
    <Screen>
      <View style={styles.head}>
        <ThemedText type="subtitle">Settings</ThemedText>
        <Link href="/account" asChild>
          <Pressable hitSlop={8}>
            <ThemedText type="small" style={{ color: Accent }}>
              Back to your profile
            </ThemedText>
          </Pressable>
        </Link>
      </View>
      <View style={styles.columns}>
        <View style={styles.main}>
          <PrivacySection user={user} />
          <PreferencesSection />
        </View>
        <View style={styles.side}>
          <AccountSection user={user} />
          <Section title="More">
            <View style={{ gap: Spacing.two }}>
              <CardAction label="Edit profile (photo, bio, countries)" onPress={() => router.push('/profile/edit')} />
              <CardAction label="Cards & memberships" onPress={() => router.push('/wallet')} />
              <CardAction label="Travel friends" onPress={() => router.push('/friends')} />
              <CardAction label="Find travellers" onPress={() => router.push('/people')} />
              <CardAction label="Help & support" onPress={() => router.push('/support')} />
            </View>
          </Section>
        </View>
      </View>
    </Screen>
  );
}

/** Handle, who can see the profile, and whether upcoming trips show. */
function PrivacySection({ user }: { user: User }) {
  const theme = useTheme();
  const [handle, setHandle] = useState(user.username || '');
  const [visibility, setVisibility] = useState<ProfileVisibility>(user.profileVisibility ?? 'travellers');
  const [showUpcoming, setShowUpcoming] = useState(user.showUpcomingTrips !== false);
  const [takenCheck, setTakenCheck] = useState<{ handle: string; taken: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggested] = useState(() => suggestHandle(user.name));
  const checking = useDebounced(handle, 400);
  const problem = handle ? handleProblem(handle) : null;
  const taken = takenCheck?.handle === handle && takenCheck.taken;

  useEffect(() => {
    let live = true;
    if (!checking || handleProblem(checking) || checking === user.username) return;
    handleAvailable(checking).then((ok) => live && setTakenCheck({ handle: checking, taken: !ok }), () => undefined);
    return () => {
      live = false;
    };
  }, [checking, user.username]);

  const dirty = handle !== (user.username || '') || visibility !== (user.profileVisibility ?? 'travellers') || showUpcoming !== (user.showUpcomingTrips !== false);
  const save = async () => {
    setError(null);
    if (handle && problem) return setError(problem);
    if (taken) return setError('Someone already has that handle. Try another.');
    setSaving(true);
    try {
      await updateProfile({ username: handle, profileVisibility: visibility, showUpcomingTrips: showUpcoming });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const link = siteUrl(profilePath({ id: user.id, username: handle && !problem ? handle : undefined })).replace(/^https?:\/\//, '');

  return (
    <Section title="Your profile link and privacy">
      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Handle</ThemedText>
        <View style={[styles.handleBox, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          <ThemedText themeColor="textSecondary">@</ThemedText>
          <TextInput
            value={handle}
            onChangeText={(t) => setHandle(cleanHandle(t))}
            placeholder={suggested}
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={24}
            style={[styles.handleInput, { color: theme.text }]}
            accessibilityLabel="Handle"
          />
        </View>
        <ThemedText type="small" themeColor={problem || taken ? undefined : 'textSecondary'} style={problem || taken ? { color: '#D93F3F' } : undefined}>
          {problem ?? (taken ? 'Someone already has that handle.' : `Your link: ${link}`)}
        </ThemedText>
        {!handle ? (
          <Pressable onPress={() => setHandle(suggested)} hitSlop={6} style={{ alignSelf: 'flex-start' }}>
            <ThemedText type="small" style={{ color: Accent }}>
              Use @{suggested}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      <View style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Who can see your profile</ThemedText>
        {VISIBILITY_CHOICES.map((c) => {
          const on = visibility === c.value;
          return (
            <Pressable
              key={c.value}
              onPress={() => setVisibility(c.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.choice, { borderColor: on ? Accent : theme.backgroundSelected, backgroundColor: on ? AccentTint : 'transparent' }]}>
              <View style={[styles.radio, { borderColor: on ? Accent : theme.textSecondary }]}>{on ? <View style={styles.radioDot} /> : null}</View>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold" style={on ? { color: '#0b3d36' } : undefined}>
                  {c.label}
                </ThemedText>
                <ThemedText type="small" style={{ color: on ? '#2d5a54' : theme.textSecondary }}>
                  {c.hint}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
        <ThemedText type="small" themeColor="textSecondary">
          Each trip and list keeps its own setting: private trips never show on your profile, and public trips still show on Discover.
        </ThemedText>
      </View>

      <View style={styles.toggleRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold">Show upcoming trips</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Trips that haven&apos;t happened yet say when you&apos;ll be away. Turn this off to show only trips you&apos;ve done.
          </ThemedText>
        </View>
        <Switch value={showUpcoming} onValueChange={setShowUpcoming} trackColor={{ true: Accent, false: theme.backgroundSelected }} />
      </View>

      <ErrorText message={error} />
      <Row style={{ alignItems: 'center', gap: Spacing.three }}>
        <Button label={saving ? 'Saving…' : 'Save'} onPress={save} disabled={saving || !dirty || !!problem || !!taken} />
        {saved ? (
          <ThemedText type="small" style={{ color: Accent }}>
            Saved ✓
          </ThemedText>
        ) : null}
      </Row>
    </Section>
  );
}

/** 12h/24h, date order, miles/km and currency (moved here from Edit profile). */
function PreferencesSection() {
  const theme = useTheme();
  const [prefs, setPrefsDraft] = useState<Prefs>(getPrefs());
  const [otherCurrency, setOtherCurrency] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  // Each pick saves straight away: there's nothing to undo here.
  const pick = (next: Prefs) => {
    setPrefsDraft(next);
    setError(null);
    savePreferences(next).then(
      () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      },
      (e: Error) => setError(e.message),
    );
  };
  const inputStyle = [styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }];
  return (
    <Section title="Preferences" aside={saved ? 'Saved ✓' : undefined}>
      <ThemedText type="small" themeColor="textSecondary">
        How times, dates, distances and prices are shown to you. Starts from your device&apos;s settings.
      </ThemedText>
      <PrefRow label="Time">
        <Chip label="1:30 PM" selected={prefs.timeFormat === '12h'} onPress={() => pick({ ...prefs, timeFormat: '12h' })} />
        <Chip label="13:30" selected={prefs.timeFormat === '24h'} onPress={() => pick({ ...prefs, timeFormat: '24h' })} />
      </PrefRow>
      <PrefRow label="Date">
        <Chip label="Fri, Apr 2" selected={prefs.dateOrder === 'md'} onPress={() => pick({ ...prefs, dateOrder: 'md' })} />
        <Chip label="Fri, 2 Apr" selected={prefs.dateOrder === 'dm'} onPress={() => pick({ ...prefs, dateOrder: 'dm' })} />
      </PrefRow>
      <PrefRow label="Distance">
        <Chip label="Miles" selected={prefs.distance === 'mi'} onPress={() => pick({ ...prefs, distance: 'mi' })} />
        <Chip label="Kilometres" selected={prefs.distance === 'km'} onPress={() => pick({ ...prefs, distance: 'km' })} />
      </PrefRow>
      <PrefRow label="Currency">
        {[...new Set([prefs.currency, ...COMMON_CURRENCIES])].map((c) => (
          <Chip key={c} label={c} selected={prefs.currency === c} onPress={() => pick({ ...prefs, currency: c })} />
        ))}
        <TextInput
          value={otherCurrency}
          onChangeText={(t) => {
            setOtherCurrency(t.toUpperCase());
            if (/^[A-Za-z]{3}$/.test(t.trim())) pick({ ...prefs, currency: t.trim().toUpperCase() });
          }}
          placeholder="Other"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="characters"
          maxLength={3}
          style={[inputStyle, { width: 80, paddingVertical: 4 }]}
        />
      </PrefRow>
      <CardAction label="Use my device's settings" onPress={() => pick(localeDefaults())} />
      <ErrorText message={error} />
    </Section>
  );
}

function AccountSection({ user }: { user: User }) {
  const owned = useStore(selectOwnedTripCount);
  const plan = planById(user.plan);
  return (
    <Section title="Account">
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary">
          Signed in as
        </ThemedText>
        <ThemedText>{user.email || '—'}</ThemedText>
      </View>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="small" themeColor="textSecondary">
          Plan
        </ThemedText>
        <ThemedText>
          <ThemedText type="smallBold">{plan.name}</ThemedText> · {owned}
          {plan.tripLimit === null ? ' trips' : ` of ${plan.tripLimit} trips used`}
        </ThemedText>
      </View>
      <Row>
        <Button label="Change plan" variant="secondary" onPress={() => router.push('/pricing')} />
        <Button
          label="Sign out"
          variant="secondary"
          onPress={async () => {
            await signOut();
            router.replace('/');
          }}
        />
        {mode === 'demo' && (
          <Button
            label="Reset demo data"
            variant="danger"
            onPress={() => {
              resetDemo();
              router.replace('/');
            }}
          />
        )}
      </Row>
    </Section>
  );
}

function Section({ title, aside, children }: { title: string; aside?: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.section, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.sectionHead}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {title}
        </ThemedText>
        {aside ? (
          <ThemedText type="small" style={{ color: Accent }}>
            {aside}
          </ThemedText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function PrefRow({ label, children }: { label: string; children: ReactNode }) {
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
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: Spacing.two },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  main: { flexGrow: 2, flexBasis: 480, gap: Spacing.four, minWidth: 280 },
  side: { flexGrow: 1, flexBasis: 300, gap: Spacing.four, minWidth: 260 },
  section: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  handleBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, maxWidth: 360 },
  handleInput: { flex: 1, paddingVertical: Spacing.two, paddingLeft: 2, fontSize: 16 },
  choice: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', borderWidth: 1, borderRadius: 12, padding: Spacing.three },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Accent },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
});
