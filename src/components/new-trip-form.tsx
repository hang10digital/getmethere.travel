import { Image } from '@/components/image';
import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { PeoplePicker } from '@/components/people-picker';
import { PlaceField } from '@/components/place-field';
import { RolePicker } from '@/components/role-picker';
import { UpgradeCard } from '@/components/upgrade-card';
import { ThemedText } from '@/components/themed-text';
import { TripCover } from '@/components/trip-cover';
import { Button, Chip, ErrorText, Field, Row, Screen, Segmented } from '@/components/ui';
import { NO_WHEN, suggestTitle, TripWhenPicker, whenFields, type TripWhen } from '@/components/trip-when';
import { shortRange } from '@/components/trip-card';
import { STAGE_LABEL, type TripStage, type TripStageOverride } from '@/lib/trip-stage';
import { Accent, Danger, Spacing } from '@/constants/theme';
import { onPhotoText } from '@/components/photo-scrim';
import { useTheme } from '@/hooks/use-theme';
import { monthLabel } from '@/lib/dates';
import { LIMITS } from '@/lib/limits';
import { useIsAdmin } from '@/lib/admin';
import { canInviteOnPlan, PEOPLE_CAP } from '@/lib/plans';
import { addTripPeople, createTrip, inviteByEmail, PlanLimitError, requestFriend } from '@/lib/api';
import { useCoverIdeas } from '@/lib/cover-ideas';
import { setPendingEmailInvite } from '@/lib/invite-email';
import { pickAndUploadPhoto } from '@/lib/photos';
import { friendLists, selectAuthReady, selectCurrentUser, selectFriendships, useStore, type State } from '@/lib/store';
import type { TripRole, User, Visibility } from '@/lib/types';
import { HScroll } from '@/components/hscroll';
import { ClientPicker } from '@/components/client-ui';
import { isPro } from '@/lib/pro';
import { useClientsOnTrips } from '@/lib/site-settings';

const EMOJIS = ['✈️', '🏝️', '🏔️', '🗺️', '🏙️', '🚗', '🎒', '🌋'];
const VISIBILITY: { value: Visibility; label: string }[] = [
  { value: 'private', label: 'Private' },
  { value: 'unlisted', label: 'Anyone with the link' },
  { value: 'public', label: 'Public (anyone can find it)' },
];
const selectUsers = (s: State) => s.users;

/**
 * The New trip form: the /trips/new page, and (Mark, 2026-12-16) a slide-up sheet from the bottom-tab + on
 * phones so you stay on the page you were on (`onClose` given = in the sheet).
 */
export function NewTripForm({ to, client, onClose }: { to?: string; client?: string; onClose?: () => void }) {
  const sheet = !!onClose;
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const users = useStore(selectUsers);
  const friendships = useStore(selectFriendships);
  const theme = useTheme();
  // Planner clients stay off (like the trip Clients tab) until the site switch turns them on.
  const clientsSwitch = useClientsOnTrips();
  // Start downloading the trip page's code now, so after Start planning it opens without a wait.
  useEffect(() => {
    void import('@/app/trips/[id]').catch(() => undefined);
  }, []);
  const wide = useWindowDimensions().width >= 960 && !sheet;
  // ?to=San%20Diego (from a guide's "Start a trip") fills in the destination and a title.
  // ?client=<id> (Clients page, a trip request) starts it for one of a planner's clients.
  const [clientId, setClientId] = useState<string | undefined>(client || undefined);
  // The name follows where and when ("Portugal in June") until you type your own.
  const [typedTitle, setTypedTitle] = useState<string | null>(null);
  const [when, setWhen] = useState<TripWhen>(NO_WHEN);
  const [stage, setStage] = useState<'auto' | TripStageOverride>('auto');
  const [destination, setDestination] = useState(to ?? '');
  // undefined = the best photo for the destination; null = no photo (use the emoji).
  const [cover, setCover] = useState<string | null | undefined>(undefined);
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [people, setPeople] = useState<string[]>([]);
  const [emails, setEmails] = useState<string[]>([]);
  const [role, setRole] = useState<TripRole>('planner');
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { ideas, looking } = useCoverIdeas(destination);
  const admin = useIsAdmin(user?.id);

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const title = typedTitle ?? suggestTitle(destination, when);
  const dates = whenFields(when);
  const autoStage: TripStage = dates.plannedStart ? 'planning' : 'dreaming';
  const shownStage: TripStage = stage === 'auto' ? autoStage : stage;
  const whenText = dates.plannedStart
    ? shortRange(dates.plannedStart, dates.plannedEnd ?? dates.plannedStart)
    : dates.roughMonth
      ? `Around ${monthLabel(dates.roughMonth, { long: true })}`
      : '';
  const coverUrl = cover === null ? undefined : (cover ?? uploaded ?? ideas[0]?.url);
  const picked = people.map((id) => users.find((u) => u.id === id)).filter((u): u is User => !!u);
  const going = [user, ...picked];
  // Everyone on the trip counts toward the plan's people cap (trip-people-cap.sql); admins have none.
  const peopleCap = admin ? null : PEOPLE_CAP[user.plan];
  const overCap = peopleCap !== null && 1 + people.length + emails.length > peopleCap;

  const upload = async () => {
    try {
      const url = await pickAndUploadPhoto('covers');
      if (url) {
        setUploaded(url);
        setCover(url);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const submit = async () => {
    if (!title.trim()) return setError('Give your trip a name.');
    if (overCap) return setError(`Your plan fits ${peopleCap} people on a trip, you included. Take some off, or upgrade for more.`);
    setBusy(true);
    setError(null);
    try {
      const trip = await createTrip({
        title,
        visibility,
        coverEmoji: emoji,
        coverUrl,
        destination,
        stage: stage === 'auto' ? undefined : stage,
        plannedStart: dates.plannedStart,
        plannedEnd: dates.plannedEnd,
        roughMonth: dates.roughMonth,
        clientId: clientsSwitch && isPro(user.plan) ? clientId : undefined,
      });
      // People are added as invited; they answer Going, Maybe or Can't make it.
      const friends = friendLists(friendships, user.id).friends;
      await addTripPeople(trip.id, people, role);
      // Someone picked from search who isn't a travel friend yet gets a friend request too.
      await Promise.all(people.filter((id) => !friends.includes(id)).map((id) => requestFriend(id).catch(() => undefined)));
      const invited = (await Promise.all(emails.map((e) => inviteByEmail(e, trip.id, role)))).filter((r) => r.status === 'invited' && r.code);
      if (invited.length) setPendingEmailInvite(trip.id, { emails: invited.map((r) => r.email), code: invited[0].code! });
      onClose?.();
      if (sheet) router.push(`/trips/${trip.id}`);
      else router.replace(`/trips/${trip.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) {
        onClose?.();
        if (sheet) router.push('/pricing?show=trips');
        else router.replace('/pricing?show=trips');
      }
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const preview = (
    <View style={{ gap: Spacing.two }}>
      <TripCover hero trip={{ id: 'new', coverUrl, coverEmoji: emoji }} height={wide ? 360 : 220}>
        <View style={styles.stage}>
          <ThemedText style={[styles.stageText, shownStage === 'booked' && { color: Accent }]}>
            {shownStage === 'booked' ? '✓ ' : ''}
            {STAGE_LABEL[shownStage].toUpperCase()}
          </ThemedText>
        </View>
        <View style={styles.overlay}>
          {destination.trim() || whenText ? (
            <ThemedText style={styles.where}>{[destination.trim() ? `📍 ${destination.trim()}` : '', whenText].filter(Boolean).join('  ·  ')}</ThemedText>
          ) : null}
          {/* Long names shrink and stop at 2 lines with … so they never run over the stage badge. */}
          <ThemedText style={[styles.title, title.trim().length > 30 && styles.titleLong]} numberOfLines={2}>
            {title.trim() || 'Your next trip'}
          </ThemedText>
          <View style={styles.faces}>
            {going.slice(0, 8).map((p, i) => (
              <View key={p.id} style={[styles.face, { marginLeft: i ? -8 : 0 }]}>
                <Avatar user={p} size={28} />
              </View>
            ))}
            <ThemedText style={styles.facesText}>
              {going.length === 1 && !emails.length ? 'Just you so far' : `${going.length + emails.length} people`}
            </ThemedText>
          </View>
        </View>
      </TripCover>
    </View>
  );

  const form = (
    <View style={{ gap: Spacing.five }}>
      <Field label="Trip name" value={title} onChangeText={setTypedTitle} placeholder="Summer in Portugal" autoFocus onSubmitEditing={submit} maxLength={LIMITS.tripTitle} />

      {clientsSwitch && isPro(user.plan) ? (
        <Section label="For a client?" hint="Optional. The trip shows up with them on your Clients page, and their link is named for them.">
          <ClientPicker value={clientId} onChange={(c) => setClientId(c?.id)} />
        </Section>
      ) : null}

      <Section above label="Where to?" hint="The main place you're going. It picks your cover photo and a name; stops fill in as you add plans.">
        <View style={{ zIndex: 30 }}>
          <PlaceField
            label="To"
            value={destination}
            onChange={(v) => {
              setDestination(v);
              setCover((c) => (c === uploaded ? c : undefined));
            }}
            placeholder="Portugal, Tokyo, Patagonia..."
            continents
          />
        </View>
      </Section>

      <Section label="When?" hint="Optional. Exact dates lay out the days to fill in; plans you add later can stretch them.">
        <TripWhenPicker value={when} onChange={setWhen} />
      </Section>

      <Section label="Stage" hint="Sets itself: Dreaming with no dates, Planning once it has dates, Booked once a flight or stay is marked ✓ Booked. Pick one if you'd rather set it.">
        <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
          <Segmented
            accessibilityLabel="Trip stage"
            value={stage}
            options={[
              { value: 'auto', label: `Automatic` },
              { value: 'dreaming', label: 'Dreaming' },
              { value: 'planning', label: 'Planning' },
              { value: 'booked', label: 'Booked' },
            ]}
            onChange={setStage}
          />
        </View>
      </Section>

      <Section label="Cover">
        <HScroll contentContainerStyle={styles.covers}>
          {uploaded ? <CoverTile url={uploaded} on={coverUrl === uploaded} onPress={() => setCover(uploaded)} /> : null}
          {ideas.map((p) => (
            <CoverTile key={p.url} url={p.url} credit={p.credit} on={coverUrl === p.url} onPress={() => setCover(p.url)} />
          ))}
          {looking && !ideas.length ? (
            <View style={[styles.tile, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" themeColor="textSecondary">
                Finding photos...
              </ThemedText>
            </View>
          ) : null}
          <Pressable onPress={upload} style={[styles.tile, styles.tileAction, { borderColor: theme.backgroundSelected }]} accessibilityRole="button">
            <ThemedText style={{ fontSize: 22 }}>📷</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Upload
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => setCover(null)}
            style={[styles.tile, styles.tileAction, { borderColor: cover === null || !coverUrl ? Accent : theme.backgroundSelected }]}
            accessibilityRole="button">
            <ThemedText style={{ fontSize: 22 }}>{emoji}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              No photo
            </ThemedText>
          </Pressable>
        </HScroll>
        {!coverUrl ? (
          <Row>
            {EMOJIS.map((e) => (
              <Chip key={e} label={e} selected={e === emoji} onPress={() => setEmoji(e)} />
            ))}
          </Row>
        ) : !destination.trim() ? (
          <ThemedText type="small" themeColor="textSecondary">
            Pick where you&apos;re going to see photos of it.
          </ThemedText>
        ) : null}
      </Section>

      <Section label="Who's coming?" hint={canInviteOnPlan(user.plan) || admin ? "Tap travel friends to add them. They get an invite and answer Going, Maybe or Can't make it." : undefined}>
        {canInviteOnPlan(user.plan) || admin ? (
          <>
            <PeoplePicker selected={people} onChange={setPeople} emails={emails} onEmailsChange={setEmails} />
            {people.length || emails.length ? (
              <RolePicker value={role} onChange={setRole} note="You can change this for each person later." />
            ) : null}
            {peopleCap !== null && (overCap || 1 + people.length + emails.length >= peopleCap - 2) ? (
              <ThemedText type="small" style={overCap ? { color: Danger } : undefined} themeColor={overCap ? undefined : 'textSecondary'}>
                {1 + people.length + emails.length} of {peopleCap} people, you included.
                {overCap ? ` That’s more than your plan fits on one trip. ${peopleCap < 20 ? 'Explorer fits 20 and Jetsetter 50.' : peopleCap < 50 ? 'Jetsetter fits 50.' : 'For a bigger group, get in touch through Help & support.'}` : ''}
              </ThemedText>
            ) : null}
          </>
        ) : (
          <UpgradeCard
            compact
            icon="👥"
            plans="Paid plans"
            title="Invite friends with a paid plan"
            text="Adding people comes with every paid plan. One paid planner is enough for the whole group, and friends on Free can still join trips they're invited to."
          />
        )}
      </Section>

      <Section label="Who can see it">
        <Row>
          {VISIBILITY.map((v) => (
            <Chip key={v.value} label={v.label} selected={v.value === visibility} onPress={() => setVisibility(v.value)} />
          ))}
        </Row>
      </Section>

      <ErrorText message={error} />
      {/* Phones: full width and stuck to the bottom of the screen while you fill the form in, so you can start any time. */}
      <View style={wide ? { alignSelf: 'flex-start' } : [styles.startBar, { backgroundColor: theme.background }]}>
        <Button label={busy ? 'Creating...' : 'Start planning'} onPress={submit} disabled={busy} block={!wide} />
      </View>
    </View>
  );

  const body = (
    <>
      {/* Title + Try it on one line, the sentence full width under it (no three squeezed columns on phones). */}
      <Pressable
        onPress={() => {
          onClose?.();
          router.push('/trips/ai');
        }} style={[styles.ai, { backgroundColor: theme.backgroundElement }]} accessibilityRole="link">
        <View style={styles.aiHead}>
          <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
            ✨ Let AI draft the whole trip
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Try it →
          </ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          Describe it in a sentence and get flights, stays and things to do, day by day.
        </ThemedText>
      </Pressable>
      {/* A city-hopping trip: start from the route (cities + nights), then fill in the days. */}
      <Pressable
        onPress={() => {
          onClose?.();
          router.push('/routes/build');
        }}
        style={[styles.ai, { backgroundColor: theme.backgroundElement }]}
        accessibilityRole="link">
        <View style={styles.aiHead}>
          <ThemedText type="smallBold" style={{ flexShrink: 1 }}>
            🧭 Visiting several cities? Build the route first
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Build →
          </ThemedText>
        </View>
      </Pressable>
      {wide ? (
        <View style={styles.columns}>
          <View style={{ flex: 1, minWidth: 0 }}>{form}</View>
          <View style={styles.side}>{preview}</View>
        </View>
      ) : (
        <>
          {preview}
          {form}
        </>
      )}
    </>
  );
  if (sheet) return body;
  return (
    <Screen>
      {/* Phones: smaller title pulled up, like My travel. */}
      <ThemedText type="subtitle" style={wide ? undefined : { fontSize: 26, lineHeight: 32, marginTop: -Spacing.three }}>
        New trip
      </ThemedText>
      {body}
    </Screen>
  );
}

function Section({ label, hint, children, above }: { label: string; hint?: string; children: React.ReactNode; above?: boolean }) {
  return (
    // `above`: a section with a drop-down list sits over the sections after it (else they draw over the list).
    <View style={[{ gap: Spacing.two }, above ? { zIndex: 30 } : null]}>
      <ThemedText type="smallBold">{label}</ThemedText>
      {hint ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ marginTop: -4 }}>
          {hint}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

function CoverTile({ url, credit, on, onPress }: { url: string; credit?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={credit ?? 'Cover photo'}>
      <View style={[styles.tile, { borderColor: on ? Accent : 'transparent', borderWidth: 3 }]}>
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        {on ? (
          <View style={styles.tick}>
            <ThemedText style={styles.tickText}>✓</ThemedText>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ai: { gap: 2, paddingVertical: Spacing.two + 2, paddingHorizontal: Spacing.three, borderRadius: 14 },
  aiHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.six },
  side: { width: 440, position: 'sticky' as 'relative', top: Spacing.three },
  stage: { position: 'absolute', top: Spacing.three, left: Spacing.three, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  stageText: { color: '#10302a', fontSize: 11, lineHeight: 16, fontWeight: '800', letterSpacing: 0.6 },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  where: { color: '#ffffff', fontSize: 14, fontWeight: '600', opacity: 0.95 },
  title: { color: '#ffffff', fontSize: 30, lineHeight: 36, fontWeight: '800', ...onPhotoText },
  titleLong: { fontSize: 22, lineHeight: 28 },
  startBar: {
    alignSelf: 'stretch',
    paddingVertical: Spacing.two,
    marginTop: -Spacing.three,
    ...(Platform.OS === 'web' ? ({ position: 'sticky', bottom: 0, zIndex: 40 } as object) : null),
  },
  faces: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.two },
  face: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)', borderRadius: 16 },
  facesText: { color: '#ffffff', fontSize: 13, fontWeight: '600', marginLeft: Spacing.two },
  covers: { gap: Spacing.two, paddingVertical: 2 },
  tile: { width: 132, height: 92, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  tileAction: { borderWidth: 1.5, borderStyle: 'dashed', gap: 2 },
  tick: { position: 'absolute', right: 6, top: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: Accent, alignItems: 'center', justifyContent: 'center' },
  tickText: { color: '#ffffff', fontSize: 13, lineHeight: 15, fontWeight: '800' },
});
