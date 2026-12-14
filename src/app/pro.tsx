import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { getCountries, type CountryCode } from 'libphonenumber-js';
import { Linking, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PlannerCover, PlannerFace } from '@/components/planner-ui';
import { Button, Card, Chip, ErrorText, Field, Row, Screen } from '@/components/ui';
import { Accent, AccentTint, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLoad } from '@/hooks/use-load';
import { pickAndUploadPhoto } from '@/lib/photos';
import { planById } from '@/lib/plans';
import { useCoverIdeas } from '@/lib/cover-ideas';
import { formatDay } from '@/lib/dates';
import {
  callingCode,
  isPro,
  joinPhone,
  LANGUAGE_CHOICES,
  loadClients,
  loadInquiries,
  loadMyPlannerProfile,
  markInquiriesSeen,
  type PlannerInquiry,
  type PlannerProfile,
  PRICE_LEVELS,
  PRO_PLAN,
  saveClient,
  savePlannerProfile,
  SPECIALTIES,
  splitPhone,
} from '@/lib/pro';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';
import { HScroll } from '@/components/hscroll';
import { SelectField } from '@/components/select-field';
import { countryByCode, flag } from '@/lib/countries';

const PERKS: { icon: string; title: string; text: string }[] = [
  { icon: '🔗', title: 'Client links', text: 'A private link to each trip for your client. No account needed, and you can switch it off any time.' },
  { icon: '👥', title: 'Clients', text: 'Keep each client with their trips, and see at a glance whether they’ve seen and approved them.' },
  { icon: '👍', title: 'Client feedback', text: 'Clients tap 👍 or 👎, comment on each plan, pick between options you offer and approve the trip.' },
  { icon: '📱', title: 'On the trip', text: 'During the trip their link opens on today’s plans, with times, booking numbers and directions.' },
  { icon: '🏷️', title: 'Your branding', text: 'Your business name, logo and contact on client links and on the printed PDF.' },
  { icon: '🧭', title: 'Find a travel planner', text: 'A photo-led profile in our planner directory, with client reviews and trip requests.' },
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

const EMPTY = (userId: string): PlannerProfile => ({ userId, businessName: '', specialties: [], destinations: [], languages: [], listed: false });

function PlannerProfileForm({ user }: { user: User }) {
  const [profile, setProfile] = useState<PlannerProfile | null>(null);
  const { error: loadError } = useLoad(() => loadMyPlannerProfile(user.id).then((p) => setProfile(p ?? EMPTY(user.id))), user.id);
  if (!profile) return loadError ? <ErrorText message={loadError} /> : null;
  return <ProfileEditor initial={profile} user={user} />;
}

/** A square or wide photo slot with an upload button. */
function PhotoSlot({
  label,
  url,
  shape,
  onUpload,
  onRemove,
  busy,
}: {
  label: string;
  url?: string;
  shape: 'logo' | 'face';
  onUpload: () => void;
  onRemove: () => void;
  busy: boolean;
}) {
  const theme = useTheme();
  const round = shape === 'face' ? 44 : 14;
  return (
    <View style={styles.slot}>
      <View style={[styles.slotBox, { borderRadius: round, borderColor: theme.backgroundSelected, backgroundColor: shape === 'logo' ? '#ffffff' : theme.background }]}>
        {url ? (
          <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit={shape === 'logo' ? 'contain' : 'cover'} />
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {label}
          </ThemedText>
        )}
      </View>
      <View style={{ gap: Spacing.one, flexShrink: 1 }}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <Row style={{ alignItems: 'center' }}>
          <Button label={busy ? 'Uploading...' : url ? 'Change' : 'Upload'} variant="secondary" disabled={busy} onPress={onUpload} />
          {url ? (
            <Pressable onPress={onRemove} hitSlop={6}>
              <ThemedText type="small" themeColor="textSecondary">
                Remove
              </ThemedText>
            </Pressable>
          ) : null}
        </Row>
      </View>
    </View>
  );
}

function ProfileEditor({ initial, user }: { initial: PlannerProfile; user: User }) {
  const theme = useTheme();
  const [p, setP] = useState(initial);
  const [destinations, setDestinations] = useState(initial.destinations.join(', '));
  const [years, setYears] = useState(initial.yearsPlanning ? String(initial.yearsPlanning) : '');
  const [phone, setPhone] = useState(() => splitPhone(initial.phone));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'face' | 'cover' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<PlannerProfile>) => {
    setP((x) => ({ ...x, ...patch }));
    setSaved(false);
  };
  const toggleIn = (key: 'specialties' | 'languages', v: string) => set({ [key]: p[key].includes(v) ? p[key].filter((x) => x !== v) : [...p[key], v] });
  const destList = destinations.split(',').map((d) => d.trim()).filter(Boolean);
  // Cover ideas: photos of the first place they plan for (other travellers' covers and Wikipedia).
  const { ideas } = useCoverIdeas(destList[0] ?? p.basedIn ?? '');

  const save = async () => {
    setError(null);
    if (p.listed && !p.businessName.trim()) return setError('Add your business name before listing yourself.');
    let e164: string | undefined;
    try {
      e164 = joinPhone(phone.country, phone.national);
    } catch (e) {
      return setError((e as Error).message);
    }
    setSaving(true);
    try {
      await savePlannerProfile({ ...p, phone: e164, destinations: destList, yearsPlanning: Number(years) || undefined });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const upload = async (what: 'logo' | 'face' | 'cover') => {
    setError(null);
    setUploading(what);
    try {
      const url = await pickAndUploadPhoto(what === 'cover' ? 'covers' : 'avatars');
      if (url) set(what === 'logo' ? { logoUrl: url } : what === 'face' ? { headshotUrl: url } : { coverUrl: url });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(null);
    }
  };

  const preview = { ...p, destinations: destList, name: user.name, avatarUrl: user.avatarUrl || undefined };

  return (
    <View style={styles.columns}>
      <View style={styles.main}>
        <Card>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            Photos
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            A big cover photo and a friendly headshot make your listing stand out. Your logo shows on client links and printouts.
          </ThemedText>
          <PlannerCover planner={preview} height={170} radius={14}>
            <View style={styles.coverButtons}>
              <Button label={uploading === 'cover' ? 'Uploading...' : 'Upload cover'} variant="secondary" disabled={!!uploading} onPress={() => void upload('cover')} />
              {p.coverUrl ? <Button label="Remove" variant="secondary" onPress={() => set({ coverUrl: undefined })} /> : null}
            </View>
          </PlannerCover>
          {ideas.length ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="small" themeColor="textSecondary">
                Or pick one of {destList[0] ?? p.basedIn}
              </ThemedText>
              <HScroll contentContainerStyle={{ gap: Spacing.two }}>
                {ideas.map((i) => (
                  <Pressable key={i.url} onPress={() => set({ coverUrl: i.url })} accessibilityLabel={i.credit}>
                    <Image
                      source={{ uri: i.url }}
                      style={[styles.idea, { borderColor: p.coverUrl === i.url ? Accent : 'transparent' }]}
                      contentFit="cover"
                    />
                  </Pressable>
                ))}
              </HScroll>
            </View>
          ) : null}
          <View style={styles.slots}>
            <PhotoSlot label="Headshot" shape="face" url={p.headshotUrl} busy={uploading === 'face'} onUpload={() => void upload('face')} onRemove={() => set({ headshotUrl: undefined })} />
            <PhotoSlot label="Logo" shape="logo" url={p.logoUrl} busy={uploading === 'logo'} onUpload={() => void upload('logo')} onRemove={() => set({ logoUrl: undefined })} />
          </View>
        </Card>

        <Card>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            Your business
          </ThemedText>
          <Field label="Business name" value={p.businessName} onChangeText={(t) => set({ businessName: t })} maxLength={80} placeholder="Wanderwell Travel" />
          <Field label="One line about you" value={p.tagline ?? ''} onChangeText={(t) => set({ tagline: t })} maxLength={120} placeholder="Slow, food-first trips to Italy and Portugal" />
          <Field
            label="Credentials (optional)"
            value={p.credentials ?? ''}
            onChangeText={(t) => set({ credentials: t })}
            maxLength={160}
            placeholder="Certified Travel Associate · IATA member · 200+ trips planned"
          />
          <Field
            label="About"
            value={p.bio ?? ''}
            onChangeText={(t) => set({ bio: t })}
            maxLength={1500}
            multiline
            numberOfLines={6}
            placeholder="How you plan, who you plan for, what you love, and a favourite trip you've planned."
          />
          <Row>
            <View style={styles.half}>
              <Field label="Based in" value={p.basedIn ?? ''} onChangeText={(t) => set({ basedIn: t })} maxLength={80} placeholder="San Diego, California" />
            </View>
            <View style={styles.half}>
              <Field
                label="Years planning trips"
                value={years}
                onChangeText={(t) => {
                  setYears(t.replace(/[^\d]/g, '').slice(0, 2));
                  setSaved(false);
                }}
                keyboardType="number-pad"
                placeholder="8"
              />
            </View>
          </Row>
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
              <Chip key={s} label={s} selected={p.specialties.includes(s)} onPress={() => toggleIn('specialties', s)} />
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
          <ThemedText type="small" themeColor="textSecondary">
            Languages you plan in
          </ThemedText>
          <Row>
            {LANGUAGE_CHOICES.map((l) => (
              <Chip key={l} label={l} selected={p.languages.includes(l)} onPress={() => toggleIn('languages', l)} />
            ))}
          </Row>
          <ThemedText type="small" themeColor="textSecondary">
            The budgets you usually plan for
          </ThemedText>
          <Row>
            {PRICE_LEVELS.map((l) => (
              <Chip key={l.value} label={`${l.label} ${l.hint}`} selected={p.priceLevel === l.value} onPress={() => set({ priceLevel: p.priceLevel === l.value ? undefined : l.value })} />
            ))}
          </Row>
          <Field
            label="Your fees"
            value={p.feeNote ?? ''}
            onChangeText={(t) => set({ feeNote: t })}
            maxLength={160}
            placeholder="Planning fee from $250 per trip, taken off your booking"
          />
        </Card>

        <Card>
          <ThemedText type="smallBold" style={{ fontSize: 17 }}>
            How clients reach you
          </ThemedText>
          <Field label="Email" value={p.contactEmail ?? ''} onChangeText={(t) => set({ contactEmail: t })} maxLength={200} keyboardType="email-address" autoCapitalize="none" />
          <Row style={{ alignItems: 'flex-end' }}>
            <SelectField<CountryCode>
              label="Phone country"
              value={phone.country}
              options={PHONE_COUNTRIES}
              onChange={(c) => {
                setPhone((x) => ({ ...x, country: c }));
                setSaved(false);
              }}
              width={220}
            />
            <View style={styles.half}>
              <Field
                label={`Phone (+${callingCode(phone.country)})`}
                value={phone.national}
                onChangeText={(t) => {
                  setPhone((x) => ({ ...x, national: t }));
                  setSaved(false);
                }}
                maxLength={30}
                keyboardType="phone-pad"
                placeholder="(805) 555-0142"
              />
            </View>
          </Row>
          <Field label="Website" value={p.website ?? ''} onChangeText={(t) => set({ website: t })} maxLength={200} autoCapitalize="none" placeholder="wanderwell.travel" />
          <Row>
            <View style={styles.third}>
              <Field label="Instagram" value={p.instagram ?? ''} onChangeText={(t) => set({ instagram: t })} maxLength={60} autoCapitalize="none" placeholder="@wanderwell" />
            </View>
            <View style={styles.third}>
              <Field label="TikTok" value={p.tiktok ?? ''} onChangeText={(t) => set({ tiktok: t })} maxLength={60} autoCapitalize="none" placeholder="@wanderwell" />
            </View>
            <View style={styles.third}>
              <Field label="Facebook page" value={p.facebook ?? ''} onChangeText={(t) => set({ facebook: t })} maxLength={200} autoCapitalize="none" placeholder="facebook.com/wanderwell" />
            </View>
          </Row>
        </Card>
      </View>

      <View style={styles.side}>
        <Card>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold">List me in Find a travel planner</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Travellers find you under Discover → Planners and can send you trip requests.
              </ThemedText>
            </View>
            <Switch value={p.listed} onValueChange={(v) => set({ listed: v })} trackColor={{ true: Accent }} accessibilityLabel="List me in Find a travel planner" />
          </View>
          <Row style={{ alignItems: 'center' }}>
            <Button label={saving ? 'Saving...' : 'Save'} disabled={saving} onPress={() => void save()} />
            {initial.listed || (saved && p.listed) ? <Button label="View my profile" variant="secondary" onPress={() => router.push(`/planners/${user.id}`)} /> : null}
            {saved ? (
              <ThemedText type="small" themeColor="textSecondary">
                Saved
              </ThemedText>
            ) : null}
          </Row>
          <ErrorText message={error} />
        </Card>

        <View style={[styles.previewCard, { borderColor: theme.backgroundSelected }]}>
          <PlannerCover planner={preview} height={110} radius={0} />
          <View style={{ marginTop: -34, marginLeft: Spacing.three }}>
            <PlannerFace planner={preview} size={60} />
          </View>
          <View style={{ padding: Spacing.three, paddingTop: Spacing.one, gap: 2 }}>
            <ThemedText type="smallBold" style={{ fontSize: 17 }} numberOfLines={1}>
              {p.businessName || user.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {p.tagline || 'Your one line shows here.'}
            </ThemedText>
          </View>
        </View>

        <Card>
          <View style={styles.switchRow}>
            <View style={{ flex: 1, gap: 2 }}>
              <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                Your clients
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Everyone you plan for, with their trips and whether they&apos;ve seen and approved them.
              </ThemedText>
            </View>
            <Button label="Open clients" variant="secondary" onPress={() => router.push('/clients' as never)} />
          </View>
        </Card>

        <TripRequests userId={user.id} />

        <View style={[styles.tip, { backgroundColor: AccentTint }]}>
          <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
            Getting reviews
          </ThemedText>
          <ThemedText type="small" style={{ color: '#2d5a54' }}>
            When a client leaves a note on their trip link they can tick &quot;You can quote this&quot;. Those notes get a &quot;Show on my
            profile&quot; switch in the trip&apos;s Clients tab.
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

/** "Plan my trip" requests from your public profile, newest first. */
function TripRequests({ userId }: { userId: string }) {
  const theme = useTheme();
  const [list, setList] = useState<PlannerInquiry[] | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    void loadInquiries(userId).then((l) => {
      if (!live) return;
      setList(l);
      const unseen = l.filter((q) => !q.seen).map((q) => q.id);
      setFresh(unseen);
      void markInquiriesSeen(unseen);
    });
    return () => {
      live = false;
    };
  }, [userId]);
  const [error, setError] = useState<string | null>(null);
  // A request becomes a client (or finds the one with that email) and a new trip for them.
  const planFor = async (q: PlannerInquiry) => {
    setError(null);
    try {
      const had = (await loadClients()).find((c) => c.email && c.email === q.email.trim().toLowerCase());
      const client = had ?? (await saveClient({ name: q.name, email: q.email, note: [q.dates, q.travellers, q.budget].filter(Boolean).join(' · ') || undefined }));
      router.push(`/trips/new?client=${client.id}${q.destination ? `&to=${encodeURIComponent(q.destination)}` : ''}` as never);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Card>
      <ErrorText message={error} />
      <ThemedText type="smallBold" style={{ fontSize: 17 }}>
        Trip requests{list?.length ? ` (${list.length})` : ''}
      </ThemedText>
      {!list?.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          When someone taps &quot;Plan my trip&quot; on your profile, their request shows up here. Reply to them by email.
        </ThemedText>
      ) : (
        list.map((q) => (
          <View key={q.id} style={[styles.request, { borderColor: theme.backgroundSelected }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two }}>
              <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
                {q.name}
                {q.destination ? ` · ${q.destination}` : ''}
              </ThemedText>
              {fresh.includes(q.id) ? (
                <View style={[styles.newPill, { backgroundColor: AccentTint }]}>
                  <ThemedText type="small" style={{ color: '#0B5D52', fontWeight: '700', fontSize: 11 }}>
                    New
                  </ThemedText>
                </View>
              ) : (
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  {formatDay(q.createdAt.slice(0, 10))}
                </ThemedText>
              )}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {[q.dates, q.travellers, q.budget].filter(Boolean).join(' · ')}
            </ThemedText>
            {q.message ? <ThemedText type="small">{q.message}</ThemedText> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'center' }}>
              <Pressable
                onPress={() => Linking.openURL(`mailto:${q.email}?subject=${encodeURIComponent(`Your trip${q.destination ? ` to ${q.destination}` : ''}`)}`)}
                hitSlop={6}>
                <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                  Reply to {q.email}
                </ThemedText>
              </Pressable>
              <Pressable onPress={() => void planFor(q)} hitSlop={6} accessibilityRole="button">
                <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                  Start a trip for {q.name.split(' ')[0]}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </Card>
  );
}

// Phone country choices: every country with a calling code on the web's dropdown; a short list of the
// most common ones on phones, where the picker is a row of chips.
const COMMON_PHONE: CountryCode[] = ['US', 'CA', 'GB', 'AU', 'NZ', 'IE', 'MX', 'FR', 'DE', 'ES', 'IT', 'PT', 'NL', 'JP', 'SG', 'ZA'];
const PHONE_COUNTRIES: { value: CountryCode; label: string }[] = (Platform.OS === 'web' ? getCountries() : COMMON_PHONE)
  .map((c) => ({ value: c, name: countryByCode(c)?.name ?? c }))
  .sort((a, b) => a.name.localeCompare(b.name))
  .map(({ value, name }) => ({ value, label: `${flag(value)} ${name} +${callingCode(value)}` }));

const styles = StyleSheet.create({
  perks: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  perk: { flexGrow: 1, flexBasis: 220, borderWidth: 1, borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  main: { flexGrow: 3, flexShrink: 1, flexBasis: 420, gap: Spacing.four, minWidth: 0 },
  side: { flexGrow: 2, flexShrink: 1, flexBasis: 300, gap: Spacing.four, minWidth: 0 },
  coverButtons: { position: 'absolute', right: Spacing.two, bottom: Spacing.two, flexDirection: 'row', gap: Spacing.two },
  idea: { width: 120, height: 72, borderRadius: 10, borderWidth: 3 },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  slot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexGrow: 1, flexBasis: 220 },
  slotBox: { width: 88, height: 88, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 0 },
  half: { flexGrow: 1, flexBasis: 200 },
  third: { flexGrow: 1, flexBasis: 160 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  previewCard: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  request: { borderTopWidth: 1, paddingTop: Spacing.two, gap: 2 },
  newPill: { borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  tip: { borderRadius: 16, padding: Spacing.three, gap: Spacing.one },
});
