import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Accent, AccentTint, Danger, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { addTripPeople, getInviteCode, tripCanInvite, tripPeople, getInviteRole, inviteByEmail, removeMember, requestFriend, setInviteRole, setMemberRole, setRsvp, updateTrip } from '@/lib/api';
import { groupSummary, isPlannerOf, memberOf, membersOf, ROLE_LABEL, RSVP_CHOICES, RSVP_LABEL, sortMembers } from '@/lib/group';
import { openInviteEmail } from '@/lib/invite-email';
import { UpgradeCard } from './upgrade-card';
import { canNativeShare, copyText, nativeShare, siteUrl } from '@/lib/share';
import { friendLists, selectCurrentUser, selectFriendships, useStore } from '@/lib/store';
import type { Rsvp, Trip, TripMember, TripRole, User, Visibility } from '@/lib/types';

import { Avatar } from './avatar';
import { LineIcon } from './line-icon';
import { PeoplePicker } from './people-picker';
import { RolePicker } from './role-picker';
import { TripFamilyPanel } from '@/components/trip-family';
import type { useTripFamily } from '@/lib/family';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Row } from './ui';

/** Below the people going: the undecided, then those who can't make it, each under a small heading. */
const GROUPS: { key: string; title: string; rsvps: Rsvp[] }[] = [
  { key: 'maybe', title: 'Maybe or not answered yet', rsvps: ['maybe', 'invited'] },
  { key: 'no', title: "Can't make it", rsvps: ['no'] },
];

const VISIBILITY: { value: Visibility; label: string; hint: string }[] = [
  { value: 'private', label: 'Private', hint: 'Only the people on this trip can see it.' },
  { value: 'unlisted', label: 'Link only', hint: 'Anyone with the view link can look, but not edit.' },
  { value: 'public', label: 'Public', hint: 'Shown on Explore for anyone to see and copy.' },
];

/**
 * Who else can see a trip: Private / Link only / Public, the hint for the current choice, and the view link
 * when it isn't private. Used in the Who's going sheet and in Trip settings. Only the owner can change it.
 */
export function VisibilityPicker({ trip, canChange, onError }: { trip: Trip; canChange: boolean; onError: (message: string | null) => void }) {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);
  const viewUrl = siteUrl(`/trips/${trip.id}`);
  const pick = (visibility: Visibility) => {
    onError(null);
    updateTrip(trip.id, { visibility }).catch((e: Error) => onError(e.message));
  };
  const copy = async () => {
    const ok = await copyText(viewUrl);
    setCopied(ok);
    if (!ok) onError('Could not copy. Select the link and copy it yourself.');
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Who else can see it</ThemedText>
      <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        {canChange ? (
          <Row>
            {VISIBILITY.map((v) => (
              <Chip key={v.value} label={v.label} selected={trip.visibility === v.value} onPress={() => pick(v.value)} />
            ))}
          </Row>
        ) : (
          <View />
        )}
        {trip.visibility !== 'private' ? (
          <Pressable onPress={copy} accessibilityRole="button" accessibilityLabel="Copy view link" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <LineIcon name={copied ? 'check' : 'link'} color={theme.textSecondary} size={14} />
            <ThemedText type="small" themeColor="textSecondary">
              {copied ? 'Copied' : 'Copy view link'}
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
      <ThemedText type="small" themeColor="textSecondary">
        {canChange ? '' : `${VISIBILITY.find((v) => v.value === trip.visibility)?.label}. `}
        {VISIBILITY.find((v) => v.value === trip.visibility)?.hint}
        {canChange ? '' : ' Only the trip owner can change this.'}
      </ThemedText>
    </View>
  );
}

/** Overlapping profile photos of the people on a trip. Green ring = has the trip open right now. */
export function PlannerAvatars({ people, online, size = 30, max = 8 }: { people: User[]; online: string[]; size?: number; max?: number }) {
  const theme = useTheme();
  const shown = people.slice(0, max);
  const more = people.length - shown.length;
  return (
    <View style={styles.avatars}>
      {shown.map((p, i) => {
        const here = online.includes(p.name.split(' ')[0]);
        return (
          <View
            key={p.id}
            accessibilityLabel={`${p.name}${here ? ', here now' : ''}`}
            style={[styles.avatar, { borderRadius: size, marginLeft: i === 0 ? 0 : -size * 0.28, borderColor: here ? '#22C55E' : theme.background }]}>
            <Avatar user={p} size={size} />
          </View>
        );
      })}
      {more > 0 ? (
        <View style={[styles.avatar, styles.more, { width: size + 4, height: size + 4, borderRadius: size, marginLeft: -size * 0.28, borderColor: theme.background, backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="small" style={{ fontSize: size * 0.36, fontWeight: '700' }}>
            +{more}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

/**
 * Everyone on a trip and how to bring more people in: who's going (with RSVPs and what each person can
 * do), adding travel friends, travellers or emails, the invite link, and who else can see the trip.
 * Everyone sees the list and their own RSVP; planners can add people (choosing Planner, Contributor or
 * Viewer); the owner changes roles, what the invite link makes people, and sharing.
 */
export function ShareSheet({
  trip,
  people,
  online,
  visible,
  onClose,
  family,
  familyReminders,
}: {
  trip: Trip;
  people: User[];
  online: string[];
  visible: boolean;
  onClose: () => void;
  /** Family members on the trip (lib/family.ts useTripFamily): kids, grown-ups and pets from profiles. */
  family?: ReturnType<typeof useTripFamily>;
  familyReminders?: string[];
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const user = useStore(selectCurrentUser);
  const friendships = useStore(selectFriendships);
  const isOwner = user?.id === trip.ownerId;
  const planner = isPlannerOf(trip, user?.id);
  const me = memberOf(trip, user?.id);
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [emails, setEmails] = useState<string[]>([]);
  const [toEmail, setToEmail] = useState<{ emails: string[]; code: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [newRole, setNewRole] = useState<TripRole>('planner');
  const [linkRole, setLinkRole] = useState<TripRole | null>(null);
  const [roleSaved, setRoleSaved] = useState(false);
  const [newLinkMade, setNewLinkMade] = useState(false);
  const [changing, setChanging] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Adding people needs someone planning the trip to be on a paid plan (null while checking).
  const [canInvite, setCanInvite] = useState<boolean | null>(null);
  // People on the trip and how many its plan allows (null cap = no limit).
  const [headcount, setHeadcount] = useState<{ count: number; cap: number | null } | null>(null);

  useEffect(() => {
    if (!visible || !planner) return;
    tripCanInvite(trip.id).then(setCanInvite).catch(() => setCanInvite(true));
  }, [visible, planner, trip.id]);

  const memberKey = (trip.members ?? []).map((m) => `${m.userId}:${m.rsvp}`).join(',') + trip.memberIds.join(',');
  useEffect(() => {
    if (!visible || !planner) return;
    tripPeople(trip)
      .then(setHeadcount)
      .catch(() => setHeadcount(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, planner, trip.id, memberKey, toEmail]);

  const cap = canInvite && headcount?.cap && headcount.cap > 1 ? headcount.cap : null;
  const spotsLeft = cap && headcount ? Math.max(0, cap - headcount.count) : null;
  const full = spotsLeft === 0;
  const tooMany = spotsLeft !== null && picked.length + emails.length > spotsLeft;

  useEffect(() => {
    if (!visible || code || !planner || !canInvite) return;
    getInviteCode(trip.id)
      .then(setCode)
      .catch((e: Error) => setError(e.message));
    getInviteRole(trip.id)
      .then(setLinkRole)
      .catch(() => setLinkRole('planner'));
  }, [visible, code, trip.id, planner, canInvite]);

  const inviteUrl = code ? siteUrl(`/join/${code}`) : '';
  const byId = new Map(people.map((p) => [p.id, p]));
  const members = sortMembers(membersOf(trip));
  const owner = byId.get(trip.ownerId);

  const renderMember = (m: TripMember) => {
    const p = byId.get(m.userId);
    if (!p) return null;
    const self = p.id === user?.id;
    return (
      <View key={p.id}>
        <PersonLine
            person={p}
          online={online}
          self={self}
          line={`${ROLE_LABEL[m.role]} · ${RSVP_LABEL[m.rsvp]}`}
          faded={m.rsvp === 'no'}>
          {isOwner ? (
            <TextAction label={changing === p.id ? 'Done' : 'Change role'} onPress={() => setChanging(changing === p.id ? null : p.id)} />
          ) : null}
          {self && m.rsvp === 'going' ? (
            <TextAction label="Change answer" onPress={() => run(() => setRsvp(trip.id, 'maybe'))} />
          ) : null}
          {isOwner || self ? (
            <TextAction
              label={self ? 'Leave' : 'Remove'}
              onPress={() =>
                run(async () => {
                  await removeMember(trip.id, p.id);
                  if (self) {
                    onClose();
                    router.replace('/trips');
                  }
                })
              }
            />
          ) : null}
        </PersonLine>
        {isOwner && changing === p.id ? (
          <View style={styles.roleEdit}>
            <RolePicker value={m.role} onChange={(role) => run(() => setMemberRole(trip.id, p.id, role))} />
          </View>
        ) : null}
      </View>
    );
  };
  const flashSaved = () => {
    setRoleSaved(true);
    setTimeout(() => setRoleSaved(false), 2000);
  };
  const going = members.filter((m) => m.rsvp === 'going');

  const copy = async (what: 'invite', url: string) => {
    const ok = await copyText(url);
    setCopied(ok ? what : null);
    if (!ok) setError('Could not copy. Select the link and copy it yourself.');
    setTimeout(() => setCopied(null), 2000);
  };

  const run = (action: () => Promise<unknown>) => {
    setError(null);
    action().catch((e: Error) => setError(e.message));
  };

  const addPeople = () =>
    run(async () => {
      setBusy(true);
      try {
        const friends = friendLists(friendships, user?.id ?? null).friends;
        await addTripPeople(trip.id, picked, newRole);
        await Promise.all(picked.filter((id) => !friends.includes(id)).map((id) => requestFriend(id).catch(() => undefined)));
        const results = await Promise.all(emails.map((e) => inviteByEmail(e, trip.id, newRole)));
        const invited = results.filter((r) => r.status === 'invited' && r.code);
        if (invited.length) setToEmail({ emails: invited.map((r) => r.email), code: invited[0].code! });
        setPicked([]);
        setEmails([]);
        setAdding(false);
      } finally {
        setBusy(false);
      }
    });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View style={styles.wrap} pointerEvents="box-none">
        <ScrollView style={[styles.sheet, { backgroundColor: theme.background }, edge]} contentContainerStyle={styles.content}>
          <View style={styles.header}>
            <View style={{ gap: 2 }}>
              <ThemedText type="subtitle" style={{ fontSize: 24 }}>
                Who&apos;s going
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {groupSummary(trip)}
                {cap && headcount ? ` · ${headcount.count} of ${cap} people` : ''}
              </ThemedText>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <ThemedText themeColor="textSecondary" style={{ fontSize: 22 }}>
                ✕
              </ThemedText>
            </Pressable>
          </View>

          {me && me.rsvp !== 'going' ? (
            <View style={[styles.box, { backgroundColor: AccentTint }]}>
              <ThemedText type="smallBold" style={{ color: '#0B5D52' }}>
                {me.rsvp === 'invited' ? 'Are you coming?' : `You said ${RSVP_LABEL[me.rsvp].toLowerCase()}`}
              </ThemedText>
              <Row>
                {RSVP_CHOICES.map((c) => (
                  <Chip key={c.value} label={c.label} selected={me.rsvp === c.value} onPress={() => run(() => setRsvp(trip.id, c.value))} />
                ))}
              </Row>
            </View>
          ) : null}

          <View style={{ gap: Spacing.one }}>
            {owner ? <PersonLine person={owner} online={online} self={owner.id === user?.id} line="Organiser · Going" /> : null}
            {going.map(renderMember)}
          </View>
          {GROUPS.map(({ key, title, rsvps }) => {
            const list = members.filter((m) => rsvps.includes(m.rsvp));
            if (!list.length) return null;
            return (
              <View key={key} style={{ gap: Spacing.one }}>
                <ThemedText type="small" themeColor="textSecondary" style={styles.groupHead}>
                  {title} · {list.length}
                </ThemedText>
                {list.map(renderMember)}
              </View>
            );
          })}

          {family ? (
            <TripFamilyPanel tripFamily={family} people={people} me={user ?? null} isOwner={isOwner} reminders={familyReminders} onError={setError} />
          ) : null}

          {toEmail && user ? (
            <View style={[styles.box, { backgroundColor: AccentTint }]}>
              <ThemedText type="small" style={{ color: '#0B5D52' }}>
                {toEmail.emails.join(', ')} {toEmail.emails.length === 1 ? "isn't" : "aren't"} on Getmethere yet. Send them the invite: when
                they sign up they&apos;re added to this trip and become your travel friends.
              </ThemedText>
              <Row>
                <Button label="Email the invite" onPress={() => openInviteEmail({ to: toEmail.emails, fromName: user.name, code: toEmail.code, tripTitle: trip.title })} />
                <Button
                  label={copied === 'invite' ? 'Copied!' : 'Copy their link'}
                  variant="secondary"
                  onPress={() => copy('invite', siteUrl(`/invite/${toEmail.code}`))}
                />
              </Row>
            </View>
          ) : null}

          {planner && canInvite === false ? (
            <UpgradeCard
              compact
              icon="👥"
              plans="Paid plans"
              title="Invite friends with a paid plan"
              text="Adding people and invite links come with every paid plan. One paid planner is enough for the whole group, and friends on Free can still join and plan."
            />
          ) : null}

          {planner && canInvite && full && headcount ? (
            <UpgradeCard
              compact
              icon="👥"
              plans={cap! < 20 ? 'Explorer and Jetsetter' : cap! < 50 ? 'Jetsetter' : 'Big groups'}
              secondary={cap! >= 50 ? { label: 'Get in touch', href: '/support/contact?from=big-group' } : undefined}
              title={`This trip is full: ${headcount.count} of ${cap} people`}
              text={
                cap! < 20
                  ? 'Explorer fits 20 people on a trip and Jetsetter fits 50. Or make room: people who say they can’t make it don’t count. Joining stays free for everyone.'
                  : cap! < 50
                    ? 'Jetsetter fits 50 people on a trip. Or make room: people who say they can’t make it don’t count. Joining stays free for everyone.'
                    : 'Planning for a school, club or a group bigger than 50? Get in touch. Or make room: people who say they can’t make it don’t count.'
              }
            />
          ) : null}

          {planner && canInvite && !full ? (
            adding ? (
              <View style={{ gap: Spacing.three, zIndex: 20 }}>
                <ThemedText type="smallBold">Add people</ThemedText>
                <PeoplePicker selected={picked} onChange={setPicked} emails={emails} onEmailsChange={setEmails} exclude={[trip.ownerId, ...trip.memberIds]} />
                {picked.length + emails.length ? <RolePicker value={newRole} onChange={setNewRole} note="You can change this for each person later." /> : null}
                {spotsLeft !== null ? (
                  <ThemedText type="small" style={tooMany ? { color: Danger } : undefined} themeColor={tooMany ? undefined : 'textSecondary'}>
                    {tooMany
                      ? `Only ${spotsLeft} more ${spotsLeft === 1 ? 'person fits' : 'people fit'} on this trip, which allows ${cap}. Take some off, or upgrade for more.`
                      : `${spotsLeft} more ${spotsLeft === 1 ? 'person fits' : 'people fit'} on this trip.`}
                  </ThemedText>
                ) : null}
                <Row>
                  <Button
                    label={busy ? 'Adding...' : `Add ${picked.length + emails.length || ''}`.trim()}
                    disabled={busy || !(picked.length + emails.length) || tooMany}
                    onPress={addPeople}
                  />
                  <Button label="Cancel" variant="secondary" onPress={() => setAdding(false)} />
                </Row>
              </View>
            ) : (
              <Pressable onPress={() => setAdding(true)} hitSlop={6} style={{ alignSelf: 'flex-start' }} accessibilityRole="button">
                <ThemedText type="smallBold" style={{ color: Accent }}>
                  + Add travel friends or invite by email
                </ThemedText>
              </Pressable>
            )
          ) : null}

          {planner && canInvite && !full ? (
            <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold">Invite link</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                One link for the whole trip, handy for a group chat. Anyone who opens it can join.
              </ThemedText>
              {isOwner && linkRole ? (
                <View style={{ gap: Spacing.one }}>
                  <Row style={{ alignItems: 'center' }}>
                    <ThemedText type="smallBold">People who join with this link become:</ThemedText>
                    {roleSaved ? (
                      <ThemedText type="small" style={{ color: Accent }}>
                        ✓ Saved
                      </ThemedText>
                    ) : null}
                  </Row>
                  <RolePicker
                    value={linkRole}
                    note="The link itself stays the same."
                    onChange={(role) =>
                      run(async () => {
                        await setInviteRole(trip.id, role);
                        setLinkRole(role);
                        flashSaved();
                      })
                    }
                  />
                </View>
              ) : linkRole ? (
                <ThemedText type="small" themeColor="textSecondary">
                  People who join with it become {linkRole === 'contributor' ? 'contributors' : linkRole === 'viewer' ? 'viewers' : 'planners'}.
                </ThemedText>
              ) : null}
              <ThemedText type="small" selectable numberOfLines={1} style={[styles.link, { backgroundColor: theme.background, color: theme.text }]}>
                {inviteUrl || 'Making a link...'}
              </ThemedText>
              <Row style={{ alignItems: 'center' }}>
                <Button label={copied === 'invite' ? 'Copied!' : 'Copy invite link'} disabled={!code} onPress={() => copy('invite', inviteUrl)} />
                {canNativeShare() && code ? (
                  <Button label="Share..." variant="secondary" onPress={() => nativeShare(trip.title, `Help me plan "${trip.title}" on Getmethere:`, inviteUrl)} />
                ) : null}
                <TextAction
                  label="New link"
                  onPress={() =>
                    run(async () => {
                      setCode(await getInviteCode(trip.id, true));
                      setNewLinkMade(true);
                    })
                  }
                />
              </Row>
              <ThemedText type="small" themeColor="textSecondary">
                {newLinkMade
                  ? 'New link made. The old one no longer works, so share this one instead.'
                  : 'New link turns off the old one, in case it was shared too widely. People already on the trip stay.'}
              </ThemedText>
            </View>
          ) : null}

          <ErrorText message={error} />
        </ScrollView>
      </View>
    </Modal>
  );
}

function PersonLine({
  person,
  online,
  self,
  line,
  faded,
  children,
}: {
  person: User;
  online: string[];
  self: boolean;
  line: string;
  faded?: boolean;
  children?: React.ReactNode;
}) {
  const here = online.includes(person.name.split(' ')[0]);
  return (
    <View style={[styles.person, faded && { opacity: 0.55 }]}>
      <Pressable onPress={() => router.push(`/people/${person.id}`)}>
        <PlannerAvatars people={[person]} online={online} size={38} />
      </Pressable>
      <View style={{ flex: 1, gap: 1 }}>
        <ThemedText type="smallBold">
          {person.name}
          {self ? <ThemedText type="small" themeColor="textSecondary">{'  you'}</ThemedText> : null}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {line}
          {here ? ' · here now' : ''}
        </ThemedText>
      </View>
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button">
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  wrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 140, maxHeight: '92%', flexGrow: 0, borderRadius: 20 },
  content: { padding: Spacing.four, gap: Spacing.four },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  box: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two },
  link: { borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one + 2 },
  groupHead: { fontWeight: '600', marginTop: Spacing.two },
  roleEdit: { paddingLeft: 38 + Spacing.three, paddingBottom: Spacing.two },
  person: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.one + 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flexWrap: 'wrap', justifyContent: 'flex-end' },
  divider: { height: 1 },
  avatars: { flexDirection: 'row', alignItems: 'center' },
  avatar: { borderWidth: 2, overflow: 'hidden' },
  more: { alignItems: 'center', justifyContent: 'center' },
});
