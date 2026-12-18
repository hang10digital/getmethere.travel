import { Link, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';

import { AiUserCredits } from '@/components/admin-ai-usage';
import { AdminPayments } from '@/components/admin-payments';
import { AccountDetailsCard, PlanGrantCard, StripeUserCard } from '@/components/admin-user-tools';
import { Action, AdminNav, DailyBars, ListRow, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, CharCount, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  accountAge,
  addUserNote,
  ago,
  deleteUserNote,
  userExtras,
  type AdminUserExtras,
  deleteTrip,
  deleteUser,
  formatDate,
  setAdmin,
  setPlan,
  setSuspended,
  setTripFeatured,
  setTripHidden,
  userDetail,
  type AdminUserDetail,
} from '@/lib/admin';
import { LIMITS } from '@/lib/limits';
import { PLANS, planById } from '@/lib/plans';
import { selectCurrentUser, useStore } from '@/lib/store';

const ACTION_LABELS: Record<string, string> = {
  set_plan: 'Plan changed',
  suspend: 'Suspended',
  unsuspend: 'Unsuspended',
  grant_admin: 'Made admin',
  revoke_admin: 'Admin removed',
  hide_trip: 'Trip hidden',
  unhide_trip: 'Trip unhidden',
  feature_trip: 'Trip featured',
  unfeature_trip: 'Trip unfeatured',
  delete_trip: 'Trip deleted',
  create_user: 'Account made by an admin',
  grant_plan: 'Plan given until a date',
  end_plan_grant: 'Given plan ended',
  change_email: 'Email changed',
  change_name: 'Name changed',
  confirm_email: 'Email marked confirmed',
  send_password_reset: 'Password reset sent',
  resend_invite: 'Invite sent again',
  trust_account: 'Trusted',
  hold_account: 'Held',
};

/** One account: profile facts, plan, suspension, admin rights, their trips and the admin history. */
export default function AdminUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useStore(selectCurrentUser);
  const theme = useTheme();
  const [user, setUser] = useState<AdminUserDetail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [extras, setExtras] = useState<AdminUserExtras | null>(null);
  const [note, setNote] = useState('');

  const reload = useCallback(
    () =>
      Promise.all([userDetail(id), userExtras(id).catch(() => null)]).then(
        ([u, x]) => (setUser(u), setExtras(x)),
        (e: Error) => setError(e.message),
      ),
    [id],
  );
  useEffect(() => {
    reload();
  }, [reload]);

  /** Runs an admin action, shows any error, then refreshes the page. */
  const run = (fn: () => Promise<void>) => async () => {
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
    await reload();
  };

  if (user === undefined) {
    return (
      <Screen>
        <AdminNav title="User" />
        <ErrorText message={error} />
      </Screen>
    );
  }
  if (user === null) {
    return (
      <Screen>
        <AdminNav title="User not found" intro="This account may have been deleted." />
      </Screen>
    );
  }
  const self = user.id === me?.id;

  return (
    <Screen>
      <AdminNav title={user.name || 'No name'} />
      <View style={{ flexDirection: 'row', gap: Spacing.three, alignItems: 'center' }}>
        <Avatar user={{ id: user.id, name: user.name, avatarUrl: user.avatar_url ?? undefined }} size={64} />
        <View style={{ flex: 1, gap: Spacing.half }}>
          <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
            <ThemedText type="smallBold">{user.email}</ThemedText>
            {user.is_admin ? <Tag label="Admin" tone="accent" /> : null}
            {user.suspended_at ? <Tag label="Suspended" tone="danger" /> : null}
            {!user.email_confirmed_at ? <Tag label="Email not confirmed" /> : null}
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {user.home_city ? user.home_city : 'No home city'}
            {extras?.home_airport ? ` (${extras.home_airport})` : ''}
            {extras?.username ? ` · @${extras.username}` : ''}
            {extras?.profile_visibility ? ` · profile ${extras.profile_visibility === 'travellers' ? 'for signed-in travellers' : extras.profile_visibility}` : ''}
          </ThemedText>
          {user.bio ? <ThemedText type="small">{user.bio}</ThemedText> : null}
          <Link href={`/people/${user.id}`}>
            <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
              Public profile
            </ThemedText>
          </Link>
        </View>
      </View>
      <ErrorText message={error} />

      <StatGrid>
        <Stat
          label="Plan"
          value={planById(user.plan).name}
          note={
            user.plan === 'free'
              ? 'Free account'
              : extras?.paid_since
                ? `Paid since ${formatDate(extras.paid_since)}`
                : 'Set by an admin'
          }
        />
        <Stat
          label="Renews"
          value={user.plan === 'free' ? '–' : extras?.plan_renews_at ? formatDate(extras.plan_renews_at) : '–'}
          note={user.plan === 'free' ? undefined : extras?.plan_renews_at ? undefined : 'No billing connected yet'}
        />
        <Stat label="Account age" value={accountAge(user.created_at)} note={`Joined ${formatDate(user.created_at)}`} />
        <Stat
          label="Last seen"
          value={ago(extras?.last_active ?? user.last_sign_in_at)}
          note={extras ? `${extras.active_days_30} active ${extras.active_days_30 === 1 ? 'day' : 'days'} in 30` : undefined}
        />
      </StatGrid>
      <StatGrid>
        <Stat label="Trips" value={user.trips.length} note={`co-planning ${user.co_planning}`} />
        <Stat label="Saves" value={extras?.saves ?? '–'} note={extras ? `${extras.lists} ${extras.lists === 1 ? 'list' : 'lists'}` : undefined} />
        <Stat label="Votes" value={extras ? extras.votes_up + extras.votes_down : '–'} note={extras ? `👍 ${extras.votes_up} · 👎 ${extras.votes_down}` : undefined} />
        <Stat label="Followers" value={user.followers} note={`following ${user.following}${extras ? ` · ${extras.friends} friends` : ''}`} />
      </StatGrid>

      <Card>
        <ThemedText type="smallBold">Plan</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Changes take effect right away and never charge or refund anyone. Card payments and refunds are in the Stripe box below.
        </ThemedText>
        <Row>
          {PLANS.map((p) => (
            <Pill key={p.id} label={p.name} selected={user.plan === p.id} onPress={run(() => setPlan(user.id, p.id))} />
          ))}
        </Row>
      </Card>

      <PlanGrantCard userId={user.id} plan={user.plan} onChanged={() => void reload()} />

      <AccountDetailsCard user={user} onChanged={() => void reload()} />

      <AiUserCredits userId={user.id} />

      <AdminPayments userId={user.id} />

      <StripeUserCard userId={user.id} />

      <Card>
        <ThemedText type="smallBold">Account</ThemedText>
        {user.suspended_at ? (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              Suspended {ago(user.suspended_at)}
              {user.suspended_reason ? `: ${user.suspended_reason}` : ''}. They can&apos;t sign in and their trips are hidden from everyone else.
            </ThemedText>
            <Row>
              <Action label="Unsuspend" tone="accent" onPress={run(() => setSuspended(user.id, false))} />
            </Row>
          </>
        ) : (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              Suspending signs them out, blocks sign-in and hides their trips from everyone else. Nothing is deleted.
            </ThemedText>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Reason (only admins see this)"
              maxLength={LIMITS.adminReason}
              placeholderTextColor={theme.textSecondary}
              style={{
                borderWidth: 1,
                borderRadius: Spacing.two,
                borderColor: theme.backgroundSelected,
                color: theme.text,
                paddingHorizontal: Spacing.three,
                paddingVertical: Spacing.two,
                fontSize: 14,
              }}
            />
            <View style={{ alignItems: 'flex-end' }}>
              <CharCount value={reason} max={LIMITS.adminReason} />
            </View>
          </>
        )}
        <Row style={{ gap: Spacing.four }}>
          {!user.suspended_at && !self && !user.is_admin ? (
            <Action
              label="Suspend"
              tone="danger"
              confirm="Tap again to suspend"
              onPress={run(async () => {
                await setSuspended(user.id, true, reason);
                setReason('');
              })}
            />
          ) : null}
          {!self && !user.suspended_at ? (
            <Action
              label={user.is_admin ? 'Remove admin' : 'Make admin'}
              confirm={user.is_admin ? 'Tap again to remove admin' : 'Tap again: full admin access'}
              onPress={run(() => setAdmin(user.id, !user.is_admin))}
            />
          ) : null}
          {!self && !user.is_admin ? (
            <Action
              label="Delete account"
              tone="danger"
              confirm="Tap again: deletes their account and trips for good"
              onPress={async () => {
                setError(null);
                try {
                  await deleteUser(user.id);
                  router.replace('/admin/users');
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            />
          ) : null}
        </Row>
        {self ? (
          <ThemedText type="small" themeColor="textSecondary">
            This is you, so suspend, delete and admin changes are off.
          </ThemedText>
        ) : user.is_admin ? (
          <ThemedText type="small" themeColor="textSecondary">
            Remove admin rights before suspending or deleting an admin.
          </ThemedText>
        ) : null}
      </Card>

      <Card>
        <ThemedText type="smallBold">Admin notes</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Private to admins. Use them for context like a refund promise or a bug they reported.
        </ThemedText>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Add a note"
          maxLength={1000}
          multiline
          placeholderTextColor={theme.textSecondary}
          style={{
            borderWidth: 1,
            borderRadius: Spacing.two,
            borderColor: theme.backgroundSelected,
            color: theme.text,
            paddingHorizontal: Spacing.three,
            paddingVertical: Spacing.two,
            fontSize: 14,
            minHeight: 44,
          }}
        />
        {note.trim() ? <Row><Action label="Save note" tone="accent" onPress={run(async () => { await addUserNote(user.id, note); setNote(''); })} /></Row> : null}
        {extras?.notes.map((n) => (
          <View key={n.id} style={{ gap: Spacing.half }}>
            <ThemedText type="small">{n.body}</ThemedText>
            <Row style={{ gap: Spacing.three, alignItems: 'center' }}>
              <ThemedText type="small" themeColor="textSecondary">
                {n.admin_name || 'Admin'} · {formatDate(n.created_at)}
              </ThemedText>
              <Action label="Delete" tone="danger" confirm="Tap again to delete" onPress={run(() => deleteUserNote(n.id))} />
            </Row>
          </View>
        ))}
      </Card>

      {extras && (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Activity, last 30 days</ThemedText>
          <DailyBars data={extras.activity} label="Active hours" />
          <ThemedText type="small" themeColor="textSecondary">
            {extras.first_active
              ? `${extras.active_days_total} active ${extras.active_days_total === 1 ? 'day' : 'days'} since ${formatDate(extras.first_active)}. Activity is tracked in hours, so a bar is how many different hours they used the site that day.`
              : 'No activity recorded yet.'}
          </ThemedText>
        </View>
      )}

      {extras && (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Support tickets</ThemedText>
          {!extras.tickets.length && (
            <ThemedText type="small" themeColor="textSecondary">
              No tickets.
            </ThemedText>
          )}
          {extras.tickets.map((t, i) => (
            <ListRow key={t.id} last={i === extras.tickets.length - 1}>
              <Link href={`/admin/support/${t.id}`} asChild>
                <Pressable style={{ flex: 1 }}>
                  <ThemedText type="smallBold">
                    #{t.number} {t.subject}
                  </ThemedText>
                </Pressable>
              </Link>
              <Tag label={t.status} tone={t.status === 'open' ? 'accent' : undefined} />
              <ThemedText type="small" themeColor="textSecondary">
                {ago(t.last_message_at)}
              </ThemedText>
            </ListRow>
          ))}
        </View>
      )}

      {extras && (extras.plan_history.length > 0 || extras.clicks_total > 0) && (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Plan history</ThemedText>
          {!extras.plan_history.length && (
            <ThemedText type="small" themeColor="textSecondary">
              No plan changes recorded.
            </ThemedText>
          )}
          {extras.plan_history.map((c, i) => (
            <ThemedText key={i} type="small" themeColor="textSecondary">
              {formatDate(c.changed_at)} · {planById(c.old_plan).name} to {planById(c.new_plan).name}
            </ThemedText>
          ))}
          {extras.clicks_total > 0 && (
            <>
              <ThemedText type="smallBold" style={{ marginTop: Spacing.two }}>
                Partner clicks ({extras.clicks_total})
              </ThemedText>
              {extras.clicks.map((c) => (
                <ThemedText key={c.brand} type="small" themeColor="textSecondary">
                  {c.brand} · {c.n} {c.n === 1 ? 'click' : 'clicks'} · last {ago(c.last_at)}
                </ThemedText>
              ))}
            </>
          )}
        </View>
      )}

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Trips</ThemedText>
        {!user.trips.length && (
          <ThemedText type="small" themeColor="textSecondary">
            No trips yet.
          </ThemedText>
        )}
        {user.trips.map((t, i) => (
          <ListRow key={t.id} last={i === user.trips.length - 1}>
            {t.cover_url ? (
              <Image source={{ uri: t.cover_url }} style={{ width: 64, height: 44, borderRadius: Spacing.one + 2, backgroundColor: theme.backgroundSelected }} />
            ) : (
              <View style={{ width: 64, height: 44, borderRadius: Spacing.one + 2, backgroundColor: theme.backgroundSelected }} />
            )}
            <View style={{ flex: 1, gap: Spacing.half }}>
              <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
                {t.visibility === 'private' ? (
                  <ThemedText type="smallBold">{t.title}</ThemedText>
                ) : (
                  <Link href={`/trips/${t.id}`} asChild>
                    <Pressable>
                      <ThemedText type="smallBold">{t.title}</ThemedText>
                    </Pressable>
                  </Link>
                )}
                <Tag label={t.visibility} />
                {t.featured_at ? <Tag label="Featured" tone="accent" /> : null}
                {t.hidden_at ? <Tag label="Hidden" tone="danger" /> : null}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {t.item_count} items · {t.like_count} likes · {t.copy_count} copies · created {ago(t.created_at)}
              </ThemedText>
            </View>
            <Row style={{ gap: Spacing.three, alignItems: 'center' }}>
              {t.visibility === 'public' && !t.hidden_at ? (
                <Action label={t.featured_at ? 'Unfeature' : 'Feature'} tone="accent" onPress={run(() => setTripFeatured(t.id, !t.featured_at))} />
              ) : null}
              <Action label={t.hidden_at ? 'Unhide' : 'Hide'} onPress={run(() => setTripHidden(t.id, !t.hidden_at))} />
              <Action label="Delete" tone="danger" confirm="Tap again to delete" onPress={run(() => deleteTrip(t.id))} />
            </Row>
          </ListRow>
        ))}
      </View>

      {user.log.length ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Admin history</ThemedText>
          {user.log.map((l, i) => (
            <ThemedText key={i} type="small" themeColor="textSecondary">
              {formatDate(l.created_at)} · {ACTION_LABELS[l.action] ?? l.action}
              {l.detail ? `: ${l.detail}` : ''}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
