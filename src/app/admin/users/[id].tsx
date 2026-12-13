import { Link, router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Action, AdminNav, ListRow, Stat, StatGrid, Tag } from '@/components/admin-ui';
import { Avatar } from '@/components/avatar';
import { Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, CharCount, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  ago,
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
import { PLANS } from '@/lib/plans';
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
};

/** One account: profile facts, plan, suspension, admin rights, their trips and the admin history. */
export default function AdminUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useStore(selectCurrentUser);
  const theme = useTheme();
  const [user, setUser] = useState<AdminUserDetail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const reload = useCallback(
    () => userDetail(id).then(setUser, (e: Error) => setError(e.message)),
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
            Joined {formatDate(user.created_at)} · last signed in {ago(user.last_sign_in_at)}
            {user.home_city ? ` · ${user.home_city}` : ''}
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
        <Stat label="Trips" value={user.trips.length} />
        <Stat label="Co-planning" value={user.co_planning} />
        <Stat label="Followers" value={user.followers} note={`following ${user.following}`} />
        <Stat label="Likes given" value={user.likes_given} />
      </StatGrid>

      <Card>
        <ThemedText type="smallBold">Plan</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Changes take effect right away. Billing isn&apos;t connected yet, so this doesn&apos;t charge or refund anyone.
        </ThemedText>
        <Row>
          {PLANS.map((p) => (
            <Pill key={p.id} label={p.name} selected={user.plan === p.id} onPress={run(() => setPlan(user.id, p.id))} />
          ))}
        </Row>
      </Card>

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

      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Trips</ThemedText>
        {!user.trips.length && (
          <ThemedText type="small" themeColor="textSecondary">
            No trips yet.
          </ThemedText>
        )}
        {user.trips.map((t, i) => (
          <ListRow key={t.id} last={i === user.trips.length - 1}>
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
