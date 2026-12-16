import { Link, Redirect, router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { SenderEmails } from '@/components/email-import';
import { LanguagesField, LicenceField, NationalityField } from '@/components/nationality-field';
import { ThemedText } from '@/components/themed-text';
import { CardAction } from '@/components/trip-card';
import { Button, Chip, ErrorText, Row, Screen, Segmented } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadMyTrips, mode, savePreferences, signOut, updateProfile } from '@/lib/api';
import { COMMON_CURRENCIES } from '@/lib/budget';
import { planById } from '@/lib/plans';
import { getPrefs, localeDefaults, type ItineraryViewPref, type Prefs } from '@/lib/prefs';
import { profilePath, VISIBILITY_CHOICES } from '@/lib/profile';
import { countryByCode, flag } from '@/lib/countries';
import { expiryStatus } from '@/lib/travel-docs';
import { useDocsAccess, useTravelDocs } from '@/lib/travel-docs-api';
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
          <NationalitySection />
          <TravelDocsSection />
          <PreferencesSection />
        </View>
        <View style={styles.side}>
          <AccountSection user={user} />
          <Section title="Emails you forward bookings from">
            <SenderEmails user={user} />
          </Section>
          <Section title="More">
            <View style={{ gap: Spacing.two }}>
              <CardAction label="Edit profile (name, username, home, photos)" onPress={() => router.push('/profile/edit')} />
              <CardAction label="Your family (kids, pets)" onPress={() => router.push('/family')} />
              <CardAction label="Cards & memberships" onPress={() => router.push('/wallet')} />
              <CardAction label="Notifications and emails (what you hear from us)" onPress={() => router.push('/account/notifications')} />
              <CardAction label="Fare and points alerts" onPress={() => router.push('/alerts')} />
              <CardAction label="People (travel friends, following, find travellers)" onPress={() => router.push('/people')} />
              <CardAction label="Pro planner tools" onPress={() => router.push('/pro')} />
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
  const [visibility, setVisibility] = useState<ProfileVisibility>(user.profileVisibility ?? 'travellers');
  const [showUpcoming, setShowUpcoming] = useState(user.showUpcomingTrips !== false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = visibility !== (user.profileVisibility ?? 'travellers') || showUpcoming !== (user.showUpcomingTrips !== false);
  const save = async () => {
    setError(null);
    setSaving(true);
    try {
      await updateProfile({ profileVisibility: visibility, showUpcomingTrips: showUpcoming });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const link = siteUrl(profilePath(user)).replace(/^https?:\/\//, '');

  return (
    <Section title="Your profile link and privacy">
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">{user.username ? `@${user.username}` : 'No username yet'}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {link}
          {'  ·  '}
          <ThemedText type="small" style={{ color: Accent }} onPress={() => router.push('/profile/edit')}>
            {user.username ? 'Change username' : 'Pick a username'}
          </ThemedText>
        </ThemedText>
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
        <Button label={saving ? 'Saving…' : 'Save'} onPress={save} disabled={saving || !dirty} />
        {saved ? (
          <ThemedText type="small" style={{ color: Accent }}>
            Saved ✓
          </ThemedText>
        ) : null}
      </Row>
    </Section>
  );
}

/** Your citizenship, licence country and languages: private, for visa, driving and language notices (free). */
function NationalitySection() {
  return (
    <Section title="About you, privately" aside="Only you">
      <ThemedText type="small" themeColor="textSecondary">
        We use these to warn you about visas, entry permits and driving permits on trips abroad, and so Ask AI can tailor its answers. Never on your
        profile or shown to anyone.
      </ThemedText>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Nationality</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          The countries you&apos;re a citizen of. Dual citizen? Add both and we&apos;ll show the easiest way in.
        </ThemedText>
      </View>
      <NationalityField />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Driving licence from</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          So we can tell you when a trip with a rental car needs an International Driving Permit.
        </ThemedText>
      </View>
      <LicenceField />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Languages you speak</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Trip pages say when you won&apos;t share a language, and Ask AI suggests phrases and English-friendly options.
        </ThemedText>
      </View>
      <LanguagesField />
      <Link href="/resources/tools/visa">
        <ThemedText type="small" style={{ color: Accent }}>
          Visa checker →
        </ThemedText>
      </Link>
    </Section>
  );
}

/** A summary of your travel documents and the way in (paid; the page itself shows the upsell). */
function TravelDocsSection() {
  const { docs, loaded } = useTravelDocs();
  const access = useDocsAccess();
  const today = new Date().toISOString().slice(0, 10);
  const facts: string[] = [];
  for (const p of docs.passports) {
    const status = expiryStatus(p.expires, today);
    facts.push(`${flag(p.country)} ${countryByCode(p.country)?.name ?? p.country} passport${status && status.tone !== 'ok' ? `: ${status.text.toLowerCase()}` : ''}`);
  }
  if (docs.ktn) facts.push('Known Traveler Number');
  const members = Object.keys(docs.members).length;
  if (members) facts.push(`${members} member ${members === 1 ? 'number' : 'numbers'}`);
  return (
    <Section title="Travel documents" aside={access === false ? 'Paid plans' : undefined}>
      <ThemedText type="small" themeColor="textSecondary">
        Passport expiry, Known Traveler and Redress numbers, seat and meal preferences, and frequent flyer and hotel numbers. Text only, encrypted,
        and only you can see them. No scans or photos of documents.
      </ThemedText>
      {loaded && facts.length ? <ThemedText type="small">{facts.join('  ·  ')}</ThemedText> : null}
      <Row>
        <Button
          label={access === false ? 'See travel documents' : facts.length ? 'Open travel documents' : 'Add travel documents'}
          variant="secondary"
          onPress={() => router.push('/documents')}
        />
      </Row>
    </Section>
  );
}

const ITINERARY_VIEW_OPTIONS: { value: ItineraryViewPref; label: string }[] = [
  { value: 'photos', label: 'Photos' },
  { value: 'day', label: 'Day by day' },
  { value: 'cards', label: 'Cards' },
  { value: 'list', label: 'List' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'map', label: 'Map' },
];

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
        How times, dates, distances and prices are shown to you, and which itinerary layout trips open on (during a trip they open on Today). Starts from your device&apos;s settings.
      </ThemedText>
      <PrefRow label="Time">
        <Segmented
          options={[{ value: '12h', label: '1:30 PM' }, { value: '24h', label: '13:30' }]}
          value={prefs.timeFormat}
          onChange={(v) => pick({ ...prefs, timeFormat: v })}
        />
      </PrefRow>
      <PrefRow label="Date">
        <Segmented
          options={[{ value: 'md', label: 'Fri, Apr 2' }, { value: 'dm', label: 'Fri, 2 Apr' }]}
          value={prefs.dateOrder}
          onChange={(v) => pick({ ...prefs, dateOrder: v })}
        />
      </PrefRow>
      <PrefRow label="Distance">
        <Segmented
          options={[{ value: 'mi', label: 'Miles' }, { value: 'km', label: 'Kilometres' }]}
          value={prefs.distance}
          onChange={(v) => pick({ ...prefs, distance: v })}
        />
      </PrefRow>
      <PrefRow label="Itinerary view">
        {ITINERARY_VIEW_OPTIONS.map((o) => (
          <Chip key={o.value} label={o.label} selected={prefs.itineraryView === o.value} onPress={() => pick({ ...prefs, itineraryView: o.value })} />
        ))}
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
  // Trips only reach the store once loaded, so a fresh visit here counted 0.
  useLoad(loadMyTrips, user.id);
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
        <Button label="Plan & billing" variant="secondary" onPress={() => router.push('/account/billing')} />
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
  main: { flexGrow: 2, flexShrink: 1, flexBasis: 480, gap: Spacing.four, minWidth: 280 },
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
