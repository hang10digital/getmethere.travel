import { Platform } from 'react-native';

import { signOut } from './api';
import { selectCurrentUser, getState } from './store';
import { isSupabaseConfigured, supabase } from './supabase';

/**
 * Account basics for Settings → Account: change password, change email, download your data, delete your account.
 * Signing in, sign-up and password resets live in api.ts.
 */

const SQL_NEEDED = 'This needs a database update first: run delete-account.sql in the Supabase SQL Editor.';

function me() {
  const user = selectCurrentUser(getState());
  if (!user) throw new Error('Sign in first.');
  return user;
}

/** Checks the current password, then sets a new one. */
export async function changePassword(current: string, next: string) {
  if (!supabase) return;
  const user = me();
  if (next.length < 8) throw new Error('Use at least 8 characters.');
  if (next === current) throw new Error('That’s your current password. Pick a new one.');
  if (!user.email) throw new Error('Your account has no email to check the password against.');
  const check = await supabase.auth.signInWithPassword({ email: user.email, password: current });
  if (check.error) throw new Error('Your current password isn’t right.');
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) throw new Error(/different from the old/i.test(error.message) ? 'That’s your current password. Pick a new one.' : error.message);
}

/**
 * Asks for a new sign-in email. Nothing changes until it's confirmed: a link goes to the new address (and, with
 * Supabase's secure email change on, the old one too). Our email hook sends them (auth_email_change template).
 */
export async function changeEmail(next: string) {
  if (!supabase) return;
  const user = me();
  const email = next.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('That doesn’t look like an email address.');
  if (email === (user.email ?? '').toLowerCase()) throw new Error('That’s already your email.');
  const { data: taken } = await supabase.rpc('email_in_use', { p_email: email });
  if (taken === true) throw new Error('Another account already uses that email.');
  const back = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/settings/account` : undefined;
  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: back });
  if (error) throw new Error(/database error/i.test(error.message) ? 'Another account already uses that email.' : error.message);
}

/** Your own rows, table by table. Tables the signed-in person can only read their own rows of need no filter. */
const OWN_TABLES: { table: string; column?: string; label: string }[] = [
  { table: 'profiles', column: 'id', label: 'profile' },
  { table: 'traveller_private', label: 'private_details' },
  { table: 'family_members', column: 'owner_id', label: 'family' },
  { table: 'traveller_wallets', label: 'wallet' },
  { table: 'lists', column: 'owner_id', label: 'lists' },
  { table: 'hearts', column: 'user_id', label: 'saves' },
  { table: 'content_votes', column: 'user_id', label: 'votes' },
  { table: 'place_reviews', column: 'user_id', label: 'place_votes' },
  { table: 'lounge_reviews', column: 'user_id', label: 'lounge_votes' },
  { table: 'trip_comments', column: 'user_id', label: 'trip_chat_messages' },
  { table: 'trip_journal', column: 'user_id', label: 'journal' },
  { table: 'follows', column: 'follower_id', label: 'following' },
  { table: 'fare_alerts', label: 'fare_alerts' },
  { table: 'flight_alert_settings', label: 'flight_alert_settings' },
  { table: 'price_watches', label: 'price_watches' },
  { table: 'notification_prefs', label: 'notification_settings' },
  { table: 'notifications', label: 'notifications' },
  { table: 'support_tickets', column: 'user_id', label: 'support_tickets' },
  { table: 'payments', label: 'payments' },
  { table: 'ai_drafts', label: 'ai_trip_drafts' },
];

/**
 * Everything we hold about you that you can read, as one JSON file: profile, trips (with their plans), lists,
 * saves, votes, wallet, family, alerts, travel documents and more. Built in the browser from your own data.
 */
export async function downloadMyData(): Promise<void> {
  const user = me();
  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    site: 'getmethere.travel',
    account: { id: user.id, email: user.email ?? null, plan: user.plan },
  };
  if (supabase) {
    const sb = supabase;
    await Promise.all(
      OWN_TABLES.map(async ({ table, column, label }) => {
        let q = sb.from(table).select('*').limit(5000);
        if (column) q = q.eq(column, user.id);
        const { data, error } = await q;
        if (!error) out[label] = table === 'profiles' ? (data?.[0] ?? null) : (data ?? []);
      }),
    );
    // Trips you own or are on, with their plans.
    const mine = await sb.from('trip_members').select('trip_id').eq('user_id', user.id).limit(5000);
    const owned = await sb.from('trips').select('id').eq('owner_id', user.id).limit(5000);
    const ids = [...new Set([...(mine.data ?? []).map((r) => r.trip_id as string), ...(owned.data ?? []).map((r) => r.id as string)])];
    const trips: unknown[] = [];
    for (let i = 0; i < ids.length; i += 100) {
      const chunk = ids.slice(i, i + 100);
      const [t, items] = await Promise.all([
        sb.from('trips').select('*').in('id', chunk),
        sb.from('itinerary_items').select('*').in('trip_id', chunk).limit(20000),
      ]);
      for (const trip of t.data ?? []) trips.push({ ...trip, plans: (items.data ?? []).filter((it) => it.trip_id === trip.id) });
    }
    out.trips = trips;
    // Travel documents are encrypted; only this call can read them back for you.
    const docs = await sb.rpc('my_travel_documents');
    if (!docs.error) out.travel_documents = docs.data ?? null;
  } else {
    out.note = 'Demo mode: no account data is stored on a server.';
  }
  const json = JSON.stringify(out, null, 2);
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `getmethere-data-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  } else {
    const { Share } = await import('react-native');
    await Share.share({ message: json, title: 'Your getmethere.travel data' });
  }
}

/** Removes your profile picture and cover uploads (your own folder only). Best effort. */
async function removeProfilePhotos(userId: string) {
  if (!supabase) return;
  const bucket = supabase.storage.from('trip-photos');
  for (const folder of ['avatars', 'covers']) {
    const { data } = await bucket.list(`${userId}/${folder}`, { limit: 1000 });
    const paths = (data ?? []).map((f) => `${userId}/${folder}/${f.name}`);
    if (paths.length) await bucket.remove(paths).catch(() => null);
  }
}

/**
 * Deletes the account for good. `confirm` must be the account email. Shared trips you started go to another
 * traveller on them; everything else of yours is deleted. Signs out afterwards.
 */
export async function deleteMyAccount(confirm: string) {
  const user = me();
  if (!isSupabaseConfigured || !supabase) {
    await signOut();
    return;
  }
  if (confirm.trim().toLowerCase() !== (user.email ?? '').toLowerCase()) throw new Error('Type your account email exactly to confirm.');
  const { error } = await supabase.rpc('delete_my_account', { confirm: confirm.trim() });
  if (error) {
    if (/function|schema cache/i.test(error.message)) throw new Error(SQL_NEEDED);
    throw new Error(error.message.replace(/^CONFIRM_MISMATCH: /, ''));
  }
  // The session token still works for a moment: clear your picture and cover files while it does.
  await removeProfilePhotos(user.id).catch(() => null);
  await signOut().catch(() => null);
}
