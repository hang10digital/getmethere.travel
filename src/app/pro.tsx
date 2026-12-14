import { Image } from 'expo-image';
import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { pickAndUploadPhoto } from '@/lib/photos';
import { planById } from '@/lib/plans';
import { isPro, loadMyPlannerProfile, PRO_PLAN, type PlannerProfile, savePlannerProfile, SPECIALTIES } from '@/lib/pro';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

const PERKS: { icon: string; title: string; text: string }[] = [
  { icon: '🔗', title: 'Client links', text: 'A private link to each trip for your client. No account needed, and you can switch it off any time.' },
  { icon: '👍', title: 'Client feedback', text: 'Clients tap 👍 or 👎 and comment on each plan. You see it all in the trip’s Clients tab.' },
  { icon: '🏷️', title: 'Your branding', text: 'Your business name, logo and contact on client links and on the printed PDF.' },
  { icon: '🧭', title: 'Find a travel planner', text: 'A profile in our planner directory with your specialties and destinations.' },
  { icon: '📋', title: 'Templates', text: 'Turn any trip into a template and reuse it for the next client with new dates.' },
  { icon: '✨', title: 'More room', text: 'Up to 1,000 trips and the most AI planner credits of any plan.' },
];

/** Pro planner tools: what the Planner plan adds, and (on it) your business profile and directory listing. */
export default function ProScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return (
    <Screen>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="subtitle">Pro planner tools</ThemedText>
        <ThemedText themeColor="textSecondary">For travel advisors, agents and anyone who plans trips for clients.</ThemedText>
      </View>
      {isPro(user.plan) ? <PlannerProfileForm user={user} /> : <ProIntro user={user} />}
    </Screen>
  );
}

function Perks() {
  const theme = useTheme();
  return (
    <View style={styles.perks}>
      {PERKS.map((p) => (
        <View key={p.title} style={[styles.perk, { borderColor: theme.backgroundSelected }]}>
          <ThemedText style={{ fontSize: 22 }}>{p.icon}</ThemedText>
          <ThemedText type="smallBold">{p.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {p.text}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

function ProIntro({ user }: { user: User }) {
  const plan = planById(PRO_PLAN);
  return (
    <>
      <Perks />
      <Card>
        <ThemedText type="smallBold">
          All of this comes with the {plan.name} plan, ${plan.pricePerYear} a year
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          You&apos;re on {planById(user.plan).name}. Online payments are coming soon. Until then, ask us through Help &amp; support and we&apos;ll
          switch your account over.
        </ThemedText>
        <Row>
          <Button label="Ask to upgrade" onPress={() => router.push('/support')} />
          <Button label="Compare plans" variant="secondary" onPress={() => router.push('/pricing')} />
          <Button label="Browse planners" variant="secondary" onPress={() => router.push('/planners')} />
        </Row>
      </Card>
    </>
  );
}

const EMPTY = (userId: string): PlannerProfile => ({ userId, businessName: '', specialties: [], destinations: [], listed: false });

function PlannerProfileForm({ user }: { user: User }) {
  const [profile, setProfile] = useState<PlannerProfile | null>(null);
  const { error: loadError } = useLoad(() => loadMyPlannerProfile(user.id).then((p) => setProfile(p ?? EMPTY(user.id))), user.id);
  if (!profile) return loadError ? <ErrorText message={loadError} /> : null;
  return <ProfileEditor initial={profile} user={user} />;
}

function ProfileEditor({ initial, user }: { initial: PlannerProfile; user: User }) {
  const theme = useTheme();
  const [p, setP] = useState(initial);
  const [destinations, setDestinations] = useState(initial.destinations.join(', '));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<PlannerProfile>) => {
    setP((x) => ({ ...x, ...patch }));
    setSaved(false);
  };
  const toggleSpecialty = (s: string) => set({ specialties: p.specialties.includes(s) ? p.specialties.filter((x) => x !== s) : [...p.specialties, s] });

  const save = async () => {
    setError(null);
    if (p.listed && !p.businessName.trim()) return setError('Add your business name before listing yourself.');
    setSaving(true);
    try {
      await savePlannerProfile({ ...p, destinations: destinations.split(',') });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async () => {
    setError(null);
    setUploading(true);
    try {
      const url = await pickAndUploadPhoto('avatars');
      if (url) set({ logoUrl: url });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.columns}>
      <View style={styles.main}>
        <Card>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            Your business
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Shown on client links, printed itineraries and your listing.
          </ThemedText>
          <View style={styles.logoRow}>
            <View style={[styles.logoBox, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
              {p.logoUrl ? (
                <Image source={{ uri: p.logoUrl }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  Logo
                </ThemedText>
              )}
            </View>
            <View style={{ gap: Spacing.two }}>
              <Button label={uploading ? 'Uploading...' : p.logoUrl ? 'Change logo' : 'Upload logo'} variant="secondary" disabled={uploading} onPress={() => void uploadLogo()} />
              {p.logoUrl ? (
                <Pressable onPress={() => set({ logoUrl: undefined })} hitSlop={6}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Remove logo
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          </View>
          <Field label="Business name" value={p.businessName} onChangeText={(t) => set({ businessName: t })} maxLength={80} placeholder="Wanderwell Travel" />
          <Field label="One line about you" value={p.tagline ?? ''} onChangeText={(t) => set({ tagline: t })} maxLength={120} placeholder="Slow, food-first trips to Italy and Portugal" />
          <Field
            label="About"
            value={p.bio ?? ''}
            onChangeText={(t) => set({ bio: t })}
            maxLength={1500}
            multiline
            numberOfLines={6}
            placeholder="How you plan, who you plan for, and what you love."
          />
          <Field label="Based in" value={p.basedIn ?? ''} onChangeText={(t) => set({ basedIn: t })} maxLength={80} placeholder="San Diego, California" />
        </Card>

        <Card>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            What you plan
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Specialties
          </ThemedText>
          <Row>
            {SPECIALTIES.map((s) => (
              <Chip key={s} label={s} selected={p.specialties.includes(s)} onPress={() => toggleSpecialty(s)} />
            ))}
          </Row>
          <Field
            label="Destinations (separate with commas)"
            value={destinations}
            onChangeText={(t) => {
              setDestinations(t);
              setSaved(false);
            }}
            placeholder="Italy, Portugal, Japan"
          />
        </Card>

        <Card>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            How clients reach you
          </ThemedText>
          <Field label="Email" value={p.contactEmail ?? ''} onChangeText={(t) => set({ contactEmail: t })} maxLength={200} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Phone" value={p.phone ?? ''} onChangeText={(t) => set({ phone: t })} maxLength={40} keyboardType="phone-pad" />
          <Field label="Website" value={p.website ?? ''} onChangeText={(t) => set({ website: t })} maxLength={200} autoCapitalize="none" placeholder="wanderwell.travel" />
        </Card>
      </View>

      <View style={styles.side}>
        <Card>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold">List me in Find a travel planner</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Travellers can find your profile by destination or specialty. Your public template trips show as samples.
              </ThemedText>
            </View>
            <Switch value={p.listed} onValueChange={(v) => set({ listed: v })} trackColor={{ true: Accent }} accessibilityLabel="List me in Find a travel planner" />
          </View>
          <Row style={{ alignItems: 'center' }}>
            <Button label={saving ? 'Saving...' : 'Save'} disabled={saving} onPress={() => void save()} />
            {saved ? (
              <ThemedText type="small" themeColor="textSecondary">
                Saved
              </ThemedText>
            ) : null}
          </Row>
          {saved && p.listed ? (
            <Link href={`/planners/${user.id}`} style={{ color: Accent, fontWeight: '600' }}>
              See your listing
            </Link>
          ) : null}
          <ErrorText message={error} />
        </Card>
        <View style={[styles.tip, { backgroundColor: AccentTint }]}>
          <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
            Sharing a trip with a client
          </ThemedText>
          <ThemedText type="small" style={{ color: '#2d5a54' }}>
            Open the trip and go to its Clients tab. Make a link for each client, then send it however you like. Their feedback shows up in the same
            tab.
          </ThemedText>
        </View>
        <Perks />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  perks: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  perk: { flexGrow: 1, flexBasis: 220, borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  main: { flexGrow: 3, flexBasis: 420, gap: Spacing.four },
  side: { flexGrow: 2, flexBasis: 300, gap: Spacing.four },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  logoBox: { width: 88, height: 88, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 6 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  tip: { borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
});
