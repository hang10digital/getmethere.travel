import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AdminNav, ListRow } from '@/components/admin-ui';
import { FilterRow, Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { ErrorText, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { ago, loadActivity, type AdminEvent } from '@/lib/admin';

const KINDS = [
  { value: 'all', label: 'Everything' },
  { value: 'signup', label: 'Signups' },
  { value: 'trip', label: 'Trips' },
  { value: 'social', label: 'Likes and follows' },
  { value: 'admin', label: 'Admin actions' },
] as const;
type Kind = (typeof KINDS)[number]['value'];

const ADMIN_VERBS: Record<string, string> = {
  set_plan: 'changed the plan of',
  suspend: 'suspended',
  unsuspend: 'unsuspended',
  grant_admin: 'made an admin:',
  revoke_admin: 'removed admin from',
  hide_trip: 'hid a trip by',
  unhide_trip: 'unhid a trip by',
  feature_trip: 'featured a trip by',
  unfeature_trip: 'unfeatured a trip by',
  delete_trip: 'deleted a trip by',
  delete_user: 'deleted an account',
  edit_lounge: 'edited the lounge',
  reset_lounge: 'undid changes to the lounge',
  edit_place_photo: 'changed the photo of',
  reset_place_photo: 'reset the photo of',
  support_reply: 'replied to support request',
  support_close: 'closed support request',
  support_reopen: 'reopened support request',
  support_delete: 'deleted support request',
  create_user: 'made an account for',
  grant_plan: 'gave a plan until a date to',
  end_plan_grant: 'ended the given plan of',
  change_email: 'changed the email of',
  change_name: 'changed the name of',
  confirm_email: 'confirmed the email of',
  send_password_reset: 'sent a password reset to',
  resend_invite: 'sent an invite again to',
  refund: 'refunded',
  cancel_subscription: 'cancelled a subscription:',
  broadcast: 'sent a message to everyone:',
  setting_pro_visible: 'switched the Professional plan:',
  setting_clients_on_trips: 'switched the Clients tab:',
  setting_banner: 'changed the site banner:',
};

function group(kind: string): Kind {
  if (kind === 'signup') return 'signup';
  if (kind === 'trip' || kind === 'copy' || kind === 'join') return 'trip';
  if (kind === 'like' || kind === 'follow') return 'social';
  return 'admin';
}

/** One readable sentence per event. */
function sentence(e: AdminEvent): { who: string; text: string } {
  const who = e.user_name || 'Someone';
  const trip = e.trip_title ? `“${e.trip_title}”` : 'a trip';
  switch (e.kind) {
    case 'signup':
      return { who, text: 'signed up' };
    case 'trip':
      return { who, text: `created ${trip}${e.detail && e.detail !== 'private' ? ` (${e.detail})` : ''}` };
    case 'copy':
      return { who, text: `copied a trip as ${trip}` };
    case 'join':
      return { who, text: `joined ${trip} as a co-planner` };
    case 'like':
      return { who, text: `liked ${trip}` };
    case 'follow':
      return { who, text: `followed ${e.detail ?? 'someone'}` };
    default: {
      // admin:<action>; detail is "<admin name>: <note>"
      const action = e.kind.replace(/^admin:/, '');
      const [admin, ...rest] = (e.detail ?? '').split(': ');
      const note = rest.join(': ');
      if (action.startsWith('support_')) {
        return { who: admin || 'An admin', text: `${ADMIN_VERBS[action] ?? action} ${note}${e.user_id ? ` from ${who}` : ''}` };
      }
      const target = action === 'delete_user' || !e.user_id ? note : `${who}${e.trip_title ? ` (${trip})` : ''}${note ? `: ${note}` : ''}`;
      return { who: admin || 'An admin', text: `${ADMIN_VERBS[action] ?? action} ${target}` };
    }
  }
}

/** Recent signups, trips, likes, follows and admin actions, newest first. */
export default function AdminActivity() {
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [kind, setKind] = useState<Kind>('all');
  const { error, loading } = useLoad(() => loadActivity(300).then(setEvents), 'activity');
  const shown = useMemo(() => events.filter((e) => kind === 'all' || group(e.kind) === kind), [events, kind]);

  return (
    <Screen>
      <AdminNav title="Activity" />
      <FilterRow>
        {KINDS.map((k) => (
          <Pill key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
        ))}
      </FilterRow>
      <ErrorText message={error} />
      {loading ? (
        <ThemedText type="small" themeColor="textSecondary">
          Loading…
        </ThemedText>
      ) : !shown.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing here yet.
        </ThemedText>
      ) : null}
      <View>
        {shown.map((e, i) => {
          const { who, text } = sentence(e);
          const isAdmin = e.kind.startsWith('admin:');
          return (
            <ListRow key={`${e.at}-${i}`} last={i === shown.length - 1}>
              <View style={{ flex: 1 }}>
                <ThemedText type="small">
                  {e.user_id && !isAdmin ? (
                    <Link href={`/admin/users/${e.user_id}`}>
                      <ThemedText type="smallBold">{who}</ThemedText>
                    </Link>
                  ) : (
                    <ThemedText type="smallBold">{who}</ThemedText>
                  )}{' '}
                  {text}
                </ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary" style={{ minWidth: 64, textAlign: 'right', marginLeft: Spacing.two }}>
                {ago(e.at)}
              </ThemedText>
            </ListRow>
          );
        })}
      </View>
    </Screen>
  );
}
