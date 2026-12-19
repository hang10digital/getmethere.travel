import { Platform } from 'react-native';
/**
 * The app's backend API. Screens call these functions; each one works in both modes:
 * - Supabase mode: reads and writes the database, then updates the client cache in store.ts.
 * - Demo mode: delegates to the in-browser demo store.
 */
import { membersOf } from './group';
import { canInviteOnPlan, PEOPLE_CAP } from './plans';
import * as store from './store';
import { markActive } from './activity';
import { forgetInvite, pendingInvite } from './pending-invite';
import { clip, LIMITS } from './limits';
import { removeAttachmentFiles } from './attachments';
import { buildCities, CITY_STYLES, filterCities, itemIsListed, itemPlaceKey, placeKeyOf, type City, type CityFilters } from './discover';
import { catalogPlaceOf, itemPlaceName } from './plan-kind';
import { compile, EMPTY_FILTERS, matches, norm, tripFacts, tripWhen, type Filters, type TripFacts } from './explore';
import { foldText, nameTier } from './name-rank';
import { loadGeo } from './geo';
import { exploreRows, FACTS_VERSION, summarize, type CitySummary } from './explore-index';
import { ITEM_SELECT, ITEM_SELECT_BASE, itemFromRow, needsItemCodesSql, tripFromRow, type ItemRow } from './trip-rows';
import { searchParams } from './explore-search-params';
import { resetAlerts } from './fare-alerts';
import { resetNotifications } from './notifications';
import { resetMessages } from './messages';
import { isSupabaseConfigured, liveSession, storedSignIn, supabase } from './supabase';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import type { NewItem } from './store';
import type { SocialCounts } from './badges';
import { HEART_KINDS, thingId, type Heart, type Heartable, type HeartKind, type ThingStats } from './hearts';
import { cleanWallet, EMPTY_WALLET, type Wallet } from './wallet';
import { watchChannel } from './live-channels';
import { liveBroadcast, liveOr, onLive } from './live';
import { trackEvent } from './tracking';
import { checkHeldVoters, noteAccount } from './vote-trust';
import { cleanStyle, type ProfileStyle } from './profile-style';
import { adoptProfilePrefs, getChosenPrefs, setPrefs, type Prefs } from './prefs';
import { adoptWelcome, noteJustJoined, setWelcomeLocal, welcomeForProfile, type WelcomeStatus } from './welcome';
import type { Category, ItemDetails, ItineraryItem, LoungeReview, PlaceReview, PlanId, ProfilePatch, ProfileVisibility, Rsvp, Trip, TripComment, TripRole, User, Visibility } from './types';

export { PlanLimitError } from './store';

export const mode: 'supabase' | 'demo' = isSupabaseConfigured ? 'supabase' : 'demo';

// ---------- Row mapping ----------

type ProfileRow = {
  id: string;
  name: string;
  home_city: string | null;
  plan: PlanId;
  avatar_url?: string | null;
  bio?: string | null;
  home_airport?: string | null;
  travel_styles?: string[] | null;
  dream_destinations?: string[] | null;
  countries_visited?: string[] | null;
  username?: string | null;
  profile_visibility?: ProfileVisibility | null;
  show_upcoming_trips?: boolean | null;
  show_rank?: boolean | null;
  profile_style?: ProfileStyle | null;
  first_name?: string | null;
  last_name?: string | null;
  cover_url?: string | null;
  instagram?: string | null;
  countries_hidden?: string[] | null;
};
/** What trip cards need about an owner. */
const PROFILE_BASIC = 'id, name, home_city, plan, avatar_url, travel_styles';
/** Everything a profile page shows (needs profile-details.sql). */
const PROFILE_DETAILS = `${PROFILE_BASIC}, bio, home_airport, dream_destinations, countries_visited`;
/** Plus the share handle and privacy settings (needs public-profiles.sql). */
const PROFILE_FULL = `${PROFILE_DETAILS}, username, profile_visibility, show_upcoming_trips`;
/** Plus first/last name, cover photo and Instagram (needs profile-extras.sql). */
const PROFILE_EXTRAS = `${PROFILE_FULL}, first_name, last_name, cover_url, instagram`;
/** Plus countries found on trips that the traveller marked as wrong (needs countries-hidden.sql). */
const PROFILE_HIDDEN = `${PROFILE_EXTRAS}, countries_hidden`;
/** True once a read shows public-profiles.sql hasn't run, so later reads skip straight to the older columns. */
let noPublicProfileColumns = false;
/** True once a read shows profile-extras.sql hasn't run. */
let noProfileExtras = false;
/** True once a read shows countries-hidden.sql hasn't run. */
let noCountriesHidden = false;
/** True once a read shows scraper-lockdown.sql (profiles_for) hasn't run. */
let noProfilesFor = false;
const profileColumns = () =>
  noPublicProfileColumns ? PROFILE_DETAILS : noProfileExtras ? PROFILE_FULL : noCountriesHidden ? PROFILE_EXTRAS : PROFILE_HIDDEN;
const missingColumn = (e: { message: string } | null) => !!e && /column|schema cache/i.test(e.message);
type TripRow = {
  id: string;
  owner_id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  cover_emoji: string;
  cover_url: string | null;
  visibility: Visibility;
  copied_from_id: string | null;
  like_count: number;
  copy_count: number;
  created_at: string;
  /** Set by admins (admin.sql); undefined until that has been run. */
  featured_at?: string | null;
  /** pro-planners.sql; undefined until that has been run. */
  is_template?: boolean;
  /** trip-archive.sql; undefined until that has been run. */
  archived_at?: string | null;
  /** trip-stages.sql; undefined until that has been run. */
  stage?: 'dreaming' | 'planning' | 'booked' | null;
  planned_start?: string | null;
  planned_end?: string | null;
  rough_month?: string | null;
  /** planner-clients.sql; undefined until that has been run. */
  client_id?: string | null;
  trip_members?: { user_id: string; role?: TripRole; rsvp?: Rsvp; invited_by?: string | null }[];
  destination?: string | null;
  owner?: ProfileRow | null;
};

// trip_members(*): role and rsvp come with travel-friends.sql; before that only user_id exists.
const TRIP_SELECT = `*, trip_members(*), owner:profiles!trips_owner_id_fkey(${PROFILE_BASIC})`;

/** Fields missing from the row (not selected) stay undefined, so the cache keeps what it already had. */
const toUser = (p: ProfileRow, email = ''): User => ({
  id: p.id,
  name: p.name || 'Traveller',
  email,
  homeCity: p.home_city ?? undefined,
  plan: p.plan,
  avatarUrl: p.avatar_url === undefined ? undefined : (p.avatar_url ?? ''),
  bio: p.bio === undefined ? undefined : (p.bio ?? ''),
  homeAirport: p.home_airport === undefined ? undefined : (p.home_airport ?? ''),
  travelStyles: p.travel_styles ?? undefined,
  dreamDestinations: p.dream_destinations ?? undefined,
  countriesVisited: p.countries_visited ?? undefined,
  username: p.username === undefined ? undefined : (p.username ?? ''),
  profileVisibility: p.profile_visibility ?? undefined,
  showUpcomingTrips: p.show_upcoming_trips ?? undefined,
  firstName: p.first_name === undefined ? undefined : (p.first_name ?? ''),
  lastName: p.last_name === undefined ? undefined : (p.last_name ?? ''),
  profileCoverUrl: p.cover_url === undefined ? undefined : (p.cover_url ?? ''),
  instagram: p.instagram === undefined ? undefined : (p.instagram ?? ''),
  countriesHidden: p.countries_hidden ?? undefined,
  showRank: p.show_rank ?? undefined,
  profileStyle: p.profile_style ?? undefined,
});

/** Reads a profile, falling back to the basic columns if profile-details.sql hasn't been run yet. */
async function fetchProfiles(ids: string[]): Promise<ProfileRow[]> {
  if (!ids.length) return [];
  // Since scraper-lockdown.sql, details (bio, countries…) only come from profiles_for(), which applies each
  // profile's privacy setting. Before that SQL has run, read the table as before.
  if (!noProfilesFor) {
    const out: ProfileRow[] = [];
    let missing = false;
    for (let i = 0; i < ids.length; i += 300) {
      const r = await db().rpc('profiles_for', { p_ids: ids.slice(i, i + 300) });
      if (r.error) {
        if (!/profiles_for|function|schema cache/i.test(r.error.message)) fail(r.error);
        missing = true;
        break;
      }
      out.push(...((r.data ?? []) as ProfileRow[]));
    }
    if (!missing) return out;
    noProfilesFor = true;
  }
  const full = await db().from('profiles').select(profileColumns()).in('id', ids);
  if (!full.error) return (full.data ?? []) as unknown as ProfileRow[];
  if (missingColumn(full.error) && !noCountriesHidden) {
    noCountriesHidden = true;
    return fetchProfiles(ids);
  }
  if (missingColumn(full.error) && !noProfileExtras) {
    noProfileExtras = true;
    return fetchProfiles(ids);
  }
  if (missingColumn(full.error) && !noPublicProfileColumns) {
    noPublicProfileColumns = true;
    return fetchProfiles(ids);
  }
  const basic = await db().from('profiles').select(PROFILE_BASIC).in('id', ids);
  fail(basic.error);
  return (basic.data ?? []) as ProfileRow[];
}

const toTrip = (r: TripRow): Trip => tripFromRow(r);
const toItem = itemFromRow;

function db() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

/** Turns database errors into messages people can read. */
/** A database error that means the function called doesn't exist yet (its SQL file hasn't been run). */
function missingFunction(error: { message: string; code?: string }): boolean {
  // PGRST202 is the API saying the function itself isn't there. Not 42883: that can come from a call inside it.
  return error.code === 'PGRST202' || /could not find the function/i.test(error.message);
}

function fail(error: { message: string } | null): never | void {
  if (!error) return;
  if (error.message.includes('PLAN_LIMIT')) throw new store.PlanLimitError();
  throw new Error(error.message.replace(/^(PAID_INVITE|TRIP_FULL): /, ''));
}

function cacheTripRows(rows: TripRow[]) {
  const owners = rows.map((r) => r.owner).filter((o): o is ProfileRow => !!o);
  if (owners.length) store.cacheUsers(owners.map((o) => toUser(o)));
  store.cacheTrips(rows.map(toTrip));
}

/**
 * Your trips saved from the AI planner, newest first, a page at a time, with how many there are in all.
 * Needs trips.made_with_ai (ai-trips.sql): before that, none. Demo mode: your trips with the planner's ✨ cover.
 */
export async function myAiTrips(offset = 0, limit = 6): Promise<{ trips: Trip[]; total: number }> {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return { trips: [], total: 0 };
  if (!supabase) {
    const all = storeSnapshot()
      .trips.filter((t) => t.ownerId === user.id && t.coverEmoji === '✨')
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
    return { trips: all.slice(offset, offset + limit), total: all.length };
  }
  const { data, error, count } = await db()
    .from('trips')
    .select(TRIP_SELECT, { count: 'exact' })
    .eq('owner_id', user.id)
    .eq('made_with_ai', true)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error || !data) return { trips: [], total: 0 };
  const rows = data as unknown as TripRow[];
  cacheTripRows(rows);
  return { trips: rows.map(toTrip), total: count ?? rows.length };
}

// ---------- Auth ----------

/** Loads the signed-in user (if any) and keeps the cache in sync with sign-in and sign-out. */
export function startSession(): () => void {
  if (!supabase) return () => {};
  const load = async (userId: string | null, email: string, joined?: string) => {
    markActive(userId);
    if (!userId) {
      adoptWelcome(null, null);
      return store.cacheSession(null);
    }
    const [profile, { data: likes }, { data: follows }] = await Promise.all([
      fetchProfiles([userId]).then((rows) => rows[0]).catch(() => undefined),
      // Oldest first, so the newest heart is last (My travel → Liked shows newest first).
      db().from('trip_likes').select('trip_id, created_at').eq('user_id', userId).order('created_at'),
      // Empty until follows.sql has been run.
      db().from('follows').select('followee_id').eq('follower_id', userId),
    ]);
    // If the profile row is missing (for example the migrations haven't run), still treat them as signed in.
    const user = profile
      ? toUser(profile, email)
      : { id: userId, name: email.split('@')[0], email, plan: 'free' as PlanId };
    // Display preferences saved on the profile (empty until preferences.sql has been run).
    // Own preferences come back from profiles_for() (the column isn't readable directly since scraper-lockdown.sql).
    let savedPrefs: unknown;
    if (profile && 'preferences' in profile) savedPrefs = (profile as { preferences?: unknown }).preferences;
    else {
      const prefs = await db().from('profiles').select('preferences').eq('id', userId).maybeSingle();
      if (!prefs.error) savedPrefs = prefs.data?.preferences;
    }
    adoptProfilePrefs(savedPrefs);
    // First-run welcome: new accounts (made in the last two weeks) that haven't finished or skipped it.
    adoptWelcome(userId, joined, (savedPrefs as { welcome?: unknown } | null | undefined)?.welcome);
    store.cacheSession(
      user,
      (likes ?? []).map((l) => l.trip_id as string),
      (follows ?? []).map((f) => f.followee_id as string),
      Object.fromEntries((likes ?? []).map((l) => [l.trip_id as string, (l as { created_at?: string }).created_at ?? ''])),
    );
    void loadWallet().catch(() => undefined);
    void loadMyHearts(userId).catch(() => undefined);
    // Remembers this account's network and whether its votes count yet (account-trust.sql).
    void noteAccount(userId);
    // Invites sent to this email (before they had an account) connect them now; then load their friends.
    // An invite link they opened before signing up counts now too (it's kept on this device until used).
    void db()
      .rpc('claim_email_invites')
      .then(async () => {
        const code = pendingInvite();
        if (!code) return;
        const { error } = await db().rpc('accept_friend_invite', { code });
        // Used, expired or their own link: either way it's done. A network blip leaves it for next time.
        if (!error || !/fetch|network/i.test(error.message)) forgetInvite();
      })
      .then(() => loadFriends())
      .then(undefined, () => undefined);
  };
  // No session doesn't always mean signed out. When the sign-in has to be refreshed (the access token lasts
  // an hour) and the refresh can't reach Supabase, say a phone coming back to a frozen tab before its network
  // is up, Supabase hands back no session but keeps the saved sign-in. Treating that as signed out sent people
  // to the sign-in page every time they looked away. So: signed out only when the saved sign-in is gone too
  // (Supabase removes it when the refresh token is really rejected, or on sign-out). Otherwise stay signed in
  // as the saved user and try the refresh again; TOKEN_REFRESHED then reloads everything.
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let retries = 0;
  const settle = async (session: Session | null, event?: AuthChangeEvent) => {
    if (session) {
      clearTimeout(retryTimer);
      retryTimer = undefined;
      retries = 0;
      return load(session.user.id, session.user.email ?? '', session.user.created_at);
    }
    const saved = event === 'SIGNED_OUT' ? null : await storedSignIn();
    if (!saved) return load(null, '');
    if (store.selectCurrentUser(storeSnapshot())?.id !== saved.id) await load(saved.id, saved.email, saved.joined);
    retrySoon();
  };
  const retry = () => {
    clearTimeout(retryTimer);
    retryTimer = undefined;
    void supabase!.auth.getSession().then(({ data }) => settle(data.session));
  };
  // Backs off 5s, 10s, 20s… up to 5 minutes; coming online or back to the tab tries at once.
  const retrySoon = () => {
    if (retryTimer) return;
    retryTimer = setTimeout(retry, Math.min(5000 * 2 ** retries++, 300000));
  };
  const onBack = () => {
    if (retryTimer && (typeof document === 'undefined' || document.visibilityState !== 'hidden')) retry();
  };
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('online', onBack);
    document.addEventListener('visibilitychange', onBack);
  }
  supabase.auth.getSession().then(({ data }) => settle(data.session));
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    // Defer so we don't call Supabase from inside its own auth callback.
    setTimeout(() => void settle(session, event), 0);
  });
  return () => {
    clearTimeout(retryTimer);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.removeEventListener('online', onBack);
      document.removeEventListener('visibilitychange', onBack);
    }
    data.subscription.unsubscribe();
  };
}

/** Signs in with email and password. In demo mode any password works. `captchaToken`: Turnstile's, when it's on. */
export async function signIn(email: string, password: string, captchaToken?: string) {
  if (!supabase) return void store.signIn('', email);
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password, options: captchaToken ? { captchaToken } : undefined });
  if (error && /captcha/i.test(error.message)) throw new Error("We couldn't check you're a real person. Wait for the check to finish, then try again.");
  if (error && /email not confirmed/i.test(error.message)) throw new Error('Confirm your email first: open the link we sent when you signed up, then sign in.');
  fail(error);
  trackEvent('login', { method: 'email' });
}

const THROWAWAY = 'Please use a permanent email address. Throwaway email services can’t be used to make an account.';

/**
 * Thrown by signUp when another account already uses the same inbox (email-aliases.sql): the same address,
 * or a "+" variant of it (mark+5@… is mark@…), or a dotted Gmail spelling. The form switches to Sign in.
 */
export class EmailInUseError extends Error {
  constructor() {
    super('You already have an account with this email. Addresses with a “+” part (like you+travel@…) count as the same inbox, so sign in with the address you joined with, or reset your password.');
    this.name = 'EmailInUseError';
  }
}

/** Whether another account already uses this inbox. False until email-aliases.sql is run. */
async function emailInUse(email: string) {
  if (!supabase) return false;
  const res = await supabase.rpc('email_in_use', { p_email: email.trim() });
  return res.data === true;
}

/**
 * Creates an account. Returns 'signed-in', or 'confirm-email' if the Supabase project requires
 * people to confirm their email first (Authentication → Sign In / Providers → Email → Confirm email).
 * next: where the email confirmation link should bring them back to (for example the invite they came from).
 * captchaToken: Turnstile's, when it's switched on.
 */
export async function signUp(name: string, email: string, password: string, next?: string, captchaToken?: string): Promise<'signed-in' | 'confirm-email'> {
  if (!supabase) {
    const before = storeSnapshot().users.length;
    const u = store.signIn(name, email);
    if (storeSnapshot().users.length > before) noteJustJoined(u.id);
    return 'signed-in';
  }
  // Throwaway email services are turned away (blocked-email-domains.sql). Before that's run, anyone can join.
  const blocked = await supabase.rpc('email_domain_blocked', { p_email: email.trim() });
  if (blocked.data === true) throw new Error(THROWAWAY);
  // One account per inbox: mark+1@… and mark+5@… can't make extra accounts (email-aliases.sql).
  if (await emailInUse(email)) throw new EmailInUseError();
  const back = next && Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}${next}` : undefined;
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: { data: name.trim() ? { name: name.trim() } : undefined, emailRedirectTo: back, ...(captchaToken ? { captchaToken } : {}) },
  });
  if (error && /captcha/i.test(error.message)) throw new Error("We couldn't check you're a real person. Wait for the check to finish, then try again.");
  if (error && /EMAIL_ALIAS_TAKEN/.test(error.message)) throw new EmailInUseError();
  if (error && /DISPOSABLE_EMAIL/.test(error.message)) throw new Error(THROWAWAY);
  // Supabase usually hides a trigger's own message behind this one, so ask which rule turned it away.
  if (error && /database error saving new user/i.test(error.message)) {
    if (await emailInUse(email)) throw new EmailInUseError();
    throw new Error(THROWAWAY);
  }
  fail(error);
  trackEvent('sign_up', { method: 'email' });
  return data.session ? 'signed-in' : 'confirm-email';
}

/**
 * Emails a link to choose a new password. The link opens /reset-password signed in (Supabase's recovery
 * session), where they pick the new one. The site's address must be in Supabase → Authentication → URL
 * Configuration → Redirect URLs, as the email confirmation links already need.
 */
export async function sendPasswordReset(email: string, captchaToken?: string) {
  if (!supabase) return;
  const back = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: back, captchaToken });
  fail(error);
}

/** Sets a new password for whoever is signed in (including someone who arrived from a reset link). */
export async function setNewPassword(password: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.updateUser({ password });
  if (error && /different from the old/i.test(error.message)) throw new Error('That’s your current password. Pick a new one.');
  fail(error);
}

export async function signOut() {
  resetAlerts();
  resetNotifications();
  resetMessages();
  if (!supabase) return store.signOut();
  await supabase.auth.signOut();
  store.cacheSession(null);
}

/** Saves display preferences: on this device straight away, and on the profile when signed in. */
export async function savePreferences(next: Partial<Prefs>) {
  setPrefs(next);
  if (!supabase) return;
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return;
  const { error } = await db().from('profiles').update({ preferences: preferencesRow() }).eq('id', user.id);
  if (error && /column|schema cache/i.test(error.message)) {
    throw new Error('Saved on this device. To keep them on your account, run preferences.sql in the Supabase SQL Editor.');
  }
  fail(error);
}

/** Everything kept in profiles.preferences: display choices plus where the first-run welcome got to. */
const preferencesRow = () => {
  const welcome = welcomeForProfile();
  return welcome ? { ...getChosenPrefs(), welcome } : getChosenPrefs();
};

/**
 * Finished, skipped or hid the first-run welcome (src/lib/welcome.ts). Kept on the profile so it shows once
 * per account; this device remembers it too, so a failed save never brings it back here.
 */
export async function saveWelcome(status: WelcomeStatus) {
  setWelcomeLocal(status);
  if (!supabase) return;
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return;
  await db().from('profiles').update({ preferences: preferencesRow() }).eq('id', user.id).then(undefined, () => undefined);
}

export async function updateProfile(patch: ProfilePatch) {
  if (!supabase) return store.updateProfile(patch);
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const blank = (v: string | undefined) => (v === undefined ? undefined : v.trim() || null);
  const base = {
    name: patch.name === undefined ? undefined : clip(patch.name.trim(), LIMITS.name),
    home_city: blank(patch.homeCity === undefined ? undefined : clip(patch.homeCity, LIMITS.homeCity)),
    avatar_url: blank(patch.avatarUrl),
    bio: blank(patch.bio),
    home_airport: blank(patch.homeAirport),
    travel_styles: patch.travelStyles,
    dream_destinations: patch.dreamDestinations?.map((d) => clip(d, LIMITS.dream)),
    countries_visited: patch.countriesVisited,
    username: patch.username === undefined ? undefined : patch.username || null,
    profile_visibility: patch.profileVisibility,
    show_upcoming_trips: patch.showUpcomingTrips,
  };
  const extras = {
    first_name: patch.firstName === undefined ? undefined : clip(patch.firstName.trim(), LIMITS.firstName) || null,
    last_name: patch.lastName === undefined ? undefined : clip(patch.lastName.trim(), LIMITS.lastName) || null,
    cover_url: blank(patch.profileCoverUrl),
    instagram: blank(patch.instagram),
  };
  // Save, then read back through fetchProfiles (detail columns can't be returned by the update itself).
  const run = async (row: object): Promise<{ data: ProfileRow | null; error: { message: string } | null }> => {
    const saved = await db().from('profiles').update(row).eq('id', user.id);
    if (saved.error) return { data: null, error: saved.error };
    const [back] = await fetchProfiles([user.id]);
    return { data: back ?? null, error: null };
  };
  const hidden = patch.countriesHidden === undefined || noCountriesHidden ? {} : { countries_hidden: patch.countriesHidden };
  let { data, error } = await run(noProfileExtras ? base : { ...base, ...extras, ...hidden });
  // Before countries-hidden.sql: save the rest, then say what didn't stick.
  let hiddenLost = noCountriesHidden && !!patch.countriesHidden?.length;
  if (error && /countries_hidden/i.test(error.message) && missingColumn(error)) {
    noCountriesHidden = true;
    hiddenLost = !!patch.countriesHidden?.length;
    ({ data, error } = await run(noProfileExtras ? base : { ...base, ...extras }));
  }
  // Before profile-extras.sql: save everything else (the full name still holds first and last).
  let extrasLost = noProfileExtras && !!(extras.cover_url || extras.instagram);
  if (error && /first_name|last_name|cover_url|instagram/i.test(error.message) && missingColumn(error)) {
    noProfileExtras = true;
    extrasLost = !!(extras.cover_url || extras.instagram);
    ({ data, error } = await run(base));
  }
  if (error && /username|profile_visibility|show_upcoming/i.test(error.message) && missingColumn(error)) {
    throw new Error('Share links and profile privacy need a database update first: run public-profiles.sql in the Supabase SQL Editor.');
  }
  if (error && /profiles_username_key|duplicate key/i.test(error.message)) throw new Error('Someone already has that username. Try another.');
  if (error && /profiles_username/i.test(error.message)) throw new Error('That username can’t be used. Try another.');
  if (missingColumn(error)) {
    throw new Error('Profiles need a database update first: run profile-details.sql in the Supabase SQL Editor.');
  }
  fail(error);
  // The rank badge switch saves on its own, so the rest still saves before show-rank.sql has run.
  if (patch.showRank !== undefined) {
    const r = await db().from('profiles').update({ show_rank: patch.showRank }).eq('id', user.id);
    if (missingColumn(r.error)) {
      if (data) store.cacheUsers([toUser(data, user.email)]);
      throw new Error('Saved, except showing your rank: that needs show-rank.sql run in the Supabase SQL Editor.');
    }
    fail(r.error);
    if (data) data = { ...data, show_rank: patch.showRank };
  }
  // Customize profile saves on its own too (profile-style.sql).
  if (patch.profileStyle !== undefined) {
    const clean = cleanStyle(patch.profileStyle);
    const r = await db().from('profiles').update({ profile_style: clean }).eq('id', user.id);
    if (missingColumn(r.error)) {
      if (data) store.cacheUsers([toUser(data, user.email)]);
      throw new Error('Customizing your profile needs profile-style.sql run in the Supabase SQL Editor first.');
    }
    fail(r.error);
    if (data) data = { ...data, profile_style: clean };
  }
  if (data) store.cacheUsers([toUser(data, user.email)]);
  if (hiddenLost) {
    throw new Error('Saved, except the countries you hid: that needs countries-hidden.sql run in the Supabase SQL Editor.');
  }
  if (extrasLost) {
    throw new Error('Saved, except your cover photo and Instagram: those need profile-extras.sql run in the Supabase SQL Editor.');
  }
}

// ---------- Wallet (private: cards, loyalty programs, memberships) ----------

/** Loads the signed-in person's wallet into the cache. Empty until wallets.sql has been run. */
export async function loadWallet(): Promise<Wallet> {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return EMPTY_WALLET;
  if (!supabase) return store.selectMyWallet(storeSnapshot()) ?? EMPTY_WALLET;
  const { data, error } = await db()
    .from('traveller_wallets')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle<Wallet>();
  if (error) return EMPTY_WALLET; // Table not created yet: behave as an empty wallet.
  const wallet = cleanWallet(data);
  store.cacheWallet(user.id, wallet);
  return wallet;
}

/** Saves the signed-in person's wallet. Only ids from the built-in lists are kept. */
export async function saveWallet(next: Wallet) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const wallet = cleanWallet(next);
  if (supabase) {
    const row = { user_id: user.id, ...wallet, updated_at: new Date().toISOString() };
    let { error } = await db().from('traveller_wallets').upsert(row);
    if (error && /points/i.test(error.message) && /column|schema cache/i.test(error.message)) {
      // Balances need wallet-points.sql; until then, still save cards, programs and memberships.
      const { points, ...rest } = row;
      ({ error } = await db().from('traveller_wallets').upsert(rest));
      if (!error && points.length) {
        throw new Error('Point balances need a database update first: run wallet-points.sql in the Supabase SQL Editor.');
      }
    }
    if (error && /relation|schema cache|does not exist/i.test(error.message)) {
      throw new Error('Your wallet needs a database update first: run wallets.sql in the Supabase SQL Editor.');
    }
    fail(error);
  }
  store.cacheWallet(user.id, wallet);
}

// ---------- Lounge ratings (public; one per person per lounge) ----------

/** A row's thumbs up or down: its vote, or (before votes.sql) its old star rating, 4-5 up and 1-2 down. */
function voteOf(r: { vote?: number | null; rating: number | null }): 1 | -1 | undefined {
  if (r.vote === 1 || r.vote === -1) return r.vote;
  if (r.vote === undefined && r.rating) return r.rating >= 4 ? 1 : r.rating <= 2 ? -1 : undefined;
  return undefined;
}

const NEEDS_VOTES = 'Votes need a quick database update first: run votes.sql in Supabase.';
/** The database is missing what votes.sql adds: the vote column, or a rating that may be left empty. */
const needsVotesSql = (message: string) =>
  /column "?vote"? .*does not exist|'vote' column|schema cache/i.test(message) || /null value in column "?rating"?/i.test(message);
const cleanComment = (note: string) => note.trim().slice(0, 1000) || null;

/** An up or down vote on a lounge (or none), with an optional comment. Replaces your earlier row. */
export async function voteLounge(loungeId: string, vote: 1 | -1 | null, note: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const now = new Date().toISOString();
  const old = store.selectLoungeReviews(loungeId)(storeSnapshot()).find((r) => r.userId === user.id);
  let createdAt = old?.createdAt ?? now;
  const comment = cleanComment(note);
  if (supabase) {
    const { data, error } = await db()
      .from('lounge_reviews')
      .upsert({ lounge_id: loungeId, user_id: user.id, vote, note: comment, rating: null, updated_at: now })
      .select('*')
      .single<LoungeReviewRow>();
    if (error && needsVotesSql(error.message)) throw new Error(NEEDS_VOTES);
    fail(error);
    if (data) createdAt = data.created_at;
  }
  store.putLoungeReview({ loungeId, userId: user.id, rating: 0, vote: vote ?? undefined, note: comment ?? undefined, createdAt });
  requestThingStats('lounge', loungeId, true);
}

/** An up or down vote on a place (or none), with an optional comment. Replaces your earlier row. */
export async function votePlace(place: PlaceToRemember, vote: 1 | -1 | null, note: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const now = new Date().toISOString();
  const old = store.selectPlaceReviews(place.placeKey)(storeSnapshot()).find((r) => r.userId === user.id);
  let createdAt = old?.createdAt ?? now;
  const comment = cleanComment(note);
  if (supabase) {
    await rememberPlace(place);
    const { data, error } = await db()
      .from('place_reviews')
      .upsert({ ...splitKey(place.placeKey), user_id: user.id, vote, note: comment, rating: null, updated_at: now })
      .select('*')
      .single<PlaceReviewRow>();
    if (error && needsVotesSql(error.message)) throw new Error(NEEDS_VOTES);
    fail(error);
    if (data) createdAt = data.created_at;
  }
  store.putPlaceReview({ placeKey: place.placeKey, userId: user.id, rating: 0, vote: vote ?? undefined, note: comment ?? undefined, createdAt });
  requestThingStats('place', place.placeKey, true);
}


type LoungeReviewRow = { lounge_id: string; user_id: string; rating: number | null; vote?: number | null; note: string | null; created_at: string };
const toReview = (r: LoungeReviewRow): LoungeReview => ({
  loungeId: r.lounge_id,
  userId: r.user_id,
  rating: r.rating ?? 0,
  vote: voteOf(r),
  note: r.note ?? undefined,
  createdAt: r.created_at,
});

/** Loads the ratings of these lounges and their authors. Empty until lounge-reviews.sql has been run. */
export async function loadLoungeReviews(loungeIds: string[]) {
  if (!supabase || !loungeIds.length) return;
  const { data, error } = await db()
    .from('lounge_reviews')
    .select('*')
    .in('lounge_id', loungeIds)
    .order('updated_at', { ascending: false })
    .limit(500);
  if (error) return; // Table not created yet: no ratings.
  const reviews = ((data ?? []) as LoungeReviewRow[]).map(toReview);
  const authors = [...new Set(reviews.map((r) => r.userId))];
  if (authors.length) store.cacheUsers((await fetchProfiles(authors)).map((p) => toUser(p)));
  await checkHeldVoters(authors);
  store.cacheLoungeReviews(loungeIds, reviews);
}

/** Rates a lounge (1 to 5) with an optional short note, replacing your earlier rating. */
export async function rateLounge(loungeId: string, rating: number, note: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const clean = { rating: Math.max(1, Math.min(5, Math.round(rating))), note: note.trim().slice(0, 280) || null };
  let createdAt = new Date().toISOString();
  if (supabase) {
    const { data, error } = await db()
      .from('lounge_reviews')
      .upsert({ lounge_id: loungeId, user_id: user.id, ...clean, updated_at: createdAt })
      .select('*')
      .single<LoungeReviewRow>();
    if (error && /relation|schema cache|does not exist/i.test(error.message)) {
      throw new Error('Lounge ratings need a database update first: run lounge-reviews.sql in the Supabase SQL Editor.');
    }
    fail(error);
    if (data) createdAt = data.created_at;
  }
  store.putLoungeReview({ loungeId, userId: user.id, rating: clean.rating, note: clean.note ?? undefined, createdAt });
}

/** Your tip on a lounge: one short note per person, like a place tip. An old star rating on the row is kept. */
export async function saveLoungeTip(loungeId: string, text: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const note = text.trim().slice(0, 280);
  if (!note) throw new Error('Write a tip first.');
  const now = new Date().toISOString();
  const old = store.selectLoungeReviews(loungeId)(storeSnapshot()).find((r) => r.userId === user.id);
  let createdAt = old?.createdAt ?? now;
  if (supabase) {
    const { data, error } = await db()
      .from('lounge_reviews')
      .upsert({ lounge_id: loungeId, user_id: user.id, note, updated_at: now })
      .select('*')
      .single<LoungeReviewRow>();
    if (error && /rating/i.test(error.message)) throw new Error('Tips need a quick database update first: run place-tips.sql in Supabase.');
    fail(error);
    if (data) createdAt = data.created_at;
  }
  store.putLoungeReview({ loungeId, userId: user.id, rating: old?.rating ?? 0, note, createdAt });
}

export async function deleteLoungeTip(loungeId: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return;
  const old = store.selectLoungeReviews(loungeId)(storeSnapshot()).find((r) => r.userId === user.id);
  if (supabase) {
    const rows = db().from('lounge_reviews');
    const match = { lounge_id: loungeId, user_id: user.id };
    fail((old?.rating ? await rows.update({ note: null }).match(match) : await rows.delete().match(match)).error);
  }
  if (old?.rating) store.putLoungeReview({ ...old, note: undefined });
  else store.removeLoungeReview(loungeId, user.id);
}

export async function deleteLoungeRating(loungeId: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return;
  if (supabase) fail((await db().from('lounge_reviews').delete().eq('lounge_id', loungeId).eq('user_id', user.id)).error);
  store.removeLoungeReview(loungeId, user.id);
  requestThingStats('lounge', loungeId, true);
}

// ---------- Places (shared places table and ratings; places.sql) ----------

const splitKey = (placeKey: string) => {
  const at = placeKey.lastIndexOf('/');
  return { city_key: placeKey.slice(0, at), slug: placeKey.slice(at + 1) };
};
const NEEDS_PLACES_SQL = 'Place ratings need a database update first: run places.sql in the Supabase SQL Editor.';

type PlaceRow = { name: string; category: string | null; subtype: string | null; location: string | null; google_place_id: string | null; wikidata_id?: string | null; info?: unknown };
type PlaceReviewRow = { city_key: string; slug: string; user_id: string; rating: number | null; vote?: number | null; note: string | null; created_at: string };
const toPlaceReview = (r: PlaceReviewRow): PlaceReview => ({
  placeKey: `${r.city_key}/${r.slug}`,
  userId: r.user_id,
  rating: r.rating ?? 0,
  vote: voteOf(r),
  note: r.note ?? undefined,
  createdAt: r.created_at,
});

/** Loads a place's row and its ratings (with their authors). Quietly empty until places.sql has been run. */
export async function loadPlace(placeKey: string) {
  if (!supabase) return;
  const k = splitKey(placeKey);
  const [row, reviews] = await Promise.all([
    db().from('places').select('*').eq('city_key', k.city_key).eq('slug', k.slug).maybeSingle<PlaceRow>(),
    db()
      .from('place_reviews')
      .select('*')
      .eq('city_key', k.city_key)
      .eq('slug', k.slug)
      .order('updated_at', { ascending: false })
      .limit(200),
  ]);
  if (!row.error) {
    const r = row.data;
    store.cachePlaceRow(
      placeKey,
      r
        ? {
            name: r.name,
            category: r.category ?? undefined,
            subtype: r.subtype ?? undefined,
            location: r.location ?? undefined,
            googlePlaceId: r.google_place_id ?? undefined,
            wikidataId: r.wikidata_id ?? undefined,
            info: r.info ?? undefined,
          }
        : null,
    );
  }
  if (reviews.error) return;
  const list = ((reviews.data ?? []) as PlaceReviewRow[]).map(toPlaceReview);
  const authors = [...new Set(list.map((r) => r.userId))];
  if (authors.length) store.cacheUsers((await fetchProfiles(authors)).map((p) => toUser(p)));
  await checkHeldVoters(authors);
  store.cachePlaceReviews(placeKey, list);
}

const placeRowJobs = new Set<string>();

/**
 * Loads just a place's row (name, details from free sources), without its ratings: for an opened plan that
 * wants its place's address. Once per place per visit; a missing row is cached as null.
 */
export async function loadPlaceRowLite(placeKey: string) {
  if (placeRowJobs.has(placeKey) || store.getState().placeRows?.[placeKey] !== undefined) return;
  // Demo mode has no catalog: no row, so the place is looked up by name instead.
  if (!supabase) return store.cachePlaceRow(placeKey, null);
  placeRowJobs.add(placeKey);
  const k = splitKey(placeKey);
  const { data, error } = await db()
    .from('places')
    .select('name, category, subtype, location, google_place_id, wikidata_id, info')
    .eq('city_key', k.city_key)
    .eq('slug', k.slug)
    .maybeSingle<PlaceRow>();
  if (error) return store.cachePlaceRow(placeKey, null);
  store.cachePlaceRow(
    placeKey,
    data
      ? {
          name: data.name,
          category: data.category ?? undefined,
          subtype: data.subtype ?? undefined,
          location: data.location ?? undefined,
          googlePlaceId: data.google_place_id ?? undefined,
          wikidataId: data.wikidata_id ?? undefined,
          info: data.info ?? undefined,
        }
      : null,
  );
}

/** loadPlaceRowLite for many places in one request (Hotels → Browse's picks were 30 requests). */
export async function loadPlaceRowsLite(placeKeys: string[]) {
  const rows = store.getState().placeRows;
  const want = [...new Set(placeKeys)].filter((k) => !placeRowJobs.has(k) && rows?.[k] === undefined);
  if (!want.length) return;
  if (!supabase) return want.forEach((k) => store.cachePlaceRow(k, null));
  want.forEach((k) => placeRowJobs.add(k));
  const { data, error } = await db()
    .from('places')
    .select('city_key, slug, name, category, subtype, location, google_place_id, wikidata_id, info')
    .in('slug', [...new Set(want.map((k) => splitKey(k).slug))]);
  const found = new Map(((error ? [] : data) ?? []).map((r) => [`${r.city_key}/${r.slug}`, r as PlaceRow]));
  for (const k of want) {
    const r = found.get(k);
    store.cachePlaceRow(
      k,
      r
        ? {
            name: r.name,
            category: r.category ?? undefined,
            subtype: r.subtype ?? undefined,
            location: r.location ?? undefined,
            googlePlaceId: r.google_place_id ?? undefined,
            wikidataId: r.wikidata_id ?? undefined,
            info: r.info ?? undefined,
          }
        : null,
    );
  }
}

/**
 * Saves a place's details from free sources (OpenStreetMap, Wikipedia) so later visitors read them from
 * the database (place-info.sql). Fills or refreshes only (180 days); best effort, signed-in only.
 */
export async function savePlaceInfo(p: Omit<PlaceToRemember, 'googlePlaceId'>, info: object): Promise<void> {
  if (!supabase || !store.selectCurrentUser(storeSnapshot())) return;
  const k = splitKey(p.placeKey);
  await db().rpc('set_place_info', {
    p_city_key: k.city_key,
    p_slug: k.slug,
    p_name: p.name,
    p_category: p.category,
    p_subtype: p.subtype,
    p_location: p.location ?? null,
    p_info: info,
  });
}

export type PlaceToRemember = { placeKey: string; name: string; category: Category; subtype: string; location?: string; googlePlaceId?: string };

/**
 * Adds a place to the shared places table, or fills in its Google id if it had none. Best effort: a place
 * page works without its row, so failures (signed out, places.sql not run yet) are ignored.
 */
export async function rememberPlace(p: PlaceToRemember) {
  if (!supabase || !store.selectCurrentUser(storeSnapshot())) return;
  const k = splitKey(p.placeKey);
  const { error } = await db().rpc('remember_place', {
    p_city_key: k.city_key,
    p_slug: k.slug,
    p_name: p.name,
    p_category: p.category,
    p_subtype: p.subtype,
    p_location: p.location ?? null,
    p_google_place_id: p.googlePlaceId ?? null,
  });
  if (!error) {
    const had = store.getState().placeRows?.[p.placeKey];
    store.cachePlaceRow(p.placeKey, { ...had, name: had?.name ?? p.name, category: p.category, subtype: p.subtype, location: p.location, googlePlaceId: had?.googlePlaceId ?? p.googlePlaceId });
  }
}

/** A place from our own catalog, as the type-ahead shows it. */
export type CatalogPlace = {
  placeKey: string;
  name: string;
  category: 'stay' | 'activity';
  subtype?: string;
  location?: string;
  googlePlaceId?: string;
  saves: number;
  ups: number;
  downs: number;
  trips: number;
};

type CatalogRow = {
  city_key: string;
  slug: string;
  name: string;
  category: 'stay' | 'activity';
  subtype: string | null;
  location: string | null;
  google_place_id: string | null;
  saves?: number;
  ups?: number;
  downs?: number;
  trips?: number;
};

/**
 * Places in our own catalog whose name matches what's typed, best first: in the plan's town (`near`)
 * first, then anywhere. Uses search_places() (place-search.sql: indexed, fast with millions of rows);
 * until that's run, a plain name match without counts. Never throws: no results instead.
 */
/** Recent catalog searches, so backspacing or retyping a name shows its places at once. */
const catalogSearches = new Map<string, Promise<CatalogPlace[]>>();

export function searchCatalog(typed: string, opts: { category?: 'stay' | 'activity'; near?: string; limit?: number } = {}): Promise<CatalogPlace[]> {
  const key = JSON.stringify([typed.trim().toLowerCase(), opts.category ?? '', opts.near?.trim().toLowerCase() ?? '', opts.limit ?? 6]);
  const seen = catalogSearches.get(key);
  if (seen) return seen;
  const found = searchCatalogNow(typed, opts);
  catalogSearches.set(key, found);
  // Nothing found (or the network failed): ask again next time.
  void found.then((r) => r.length === 0 && catalogSearches.delete(key));
  if (catalogSearches.size > 100) catalogSearches.delete(catalogSearches.keys().next().value as string);
  return found;
}

async function searchCatalogNow(typed: string, opts: { category?: 'stay' | 'activity'; near?: string; limit?: number }): Promise<CatalogPlace[]> {
  const q = typed.trim();
  if (!supabase || q.length < 2) return [];
  const toPlace = (r: CatalogRow): CatalogPlace => ({
    placeKey: `${r.city_key}/${r.slug}`,
    name: r.name,
    category: r.category,
    subtype: r.subtype ?? undefined,
    location: r.location ?? undefined,
    googlePlaceId: r.google_place_id ?? undefined,
    saves: r.saves ?? 0,
    ups: r.ups ?? 0,
    downs: r.downs ?? 0,
    trips: r.trips ?? 0,
  });
  const want = opts.limit ?? 6;
  // A row named like a plan ("Lunch at Liberty Public Market") is the real place twice over: the nightly job
  // folds it into that place, and until then it isn't offered.
  const realPlaces = (rows: CatalogRow[]) =>
    rows.filter((r) => r.category !== 'activity' || !catalogPlaceOf(r.name, r.location?.split(',')[0])).slice(0, want).map(toPlace);
  try {
    const { data, error } = await db().rpc('search_places', {
      p_q: q,
      p_category: opts.category ?? null,
      p_city: opts.near?.trim() || null,
      p_limit: want + 2,
    });
    if (!error) return realPlaces((data ?? []) as CatalogRow[]);
    if (q.length < 3) return [];
    // place-search.sql not run yet: a simple name match.
    let query = db()
      .from('places')
      .select('city_key, slug, name, category, subtype, location, google_place_id')
      .ilike('name', `%${q.replace(/[%_\\]/g, '')}%`)
      .limit(want + 2);
    if (opts.category) query = query.eq('category', opts.category);
    const res = await query;
    return realPlaces((res.data ?? []) as CatalogRow[]);
  } catch {
    return [];
  }
}

/**
 * The header search's quick name matches (site-search.sql): cities by name, best match first, and places with
 * a word starting with what was typed. null when that SQL hasn't been run yet, so the caller can fall back.
 */
export async function siteSearchNames(typed: string): Promise<{ cities: { key: string; name: string; country?: string; tripCount: number }[]; places: CatalogPlace[] } | null> {
  const q = typed.trim();
  if (!supabase || q.length < 2) return { cities: [], places: [] };
  const missing = (e: { message: string } | null) => !!e && /function|schema cache|does not exist/i.test(e.message);
  const [c, p] = await Promise.all([
    db().rpc('site_search_cities', { p_q: q, p_limit: 5 }),
    q.length >= 3 ? db().rpc('site_search_places', { p_q: q, p_limit: 12 }) : Promise.resolve({ data: [], error: null }),
  ]);
  if (missing(c.error) || missing(p.error)) return null;
  return {
    cities: ((c.error ? [] : c.data ?? []) as { city_key: string; name: string; country: string | null; trips: number }[]).map((r) => ({
      key: r.city_key,
      name: r.name,
      country: r.country ?? undefined,
      tripCount: Number(r.trips),
    })),
    places: ((p.error ? [] : p.data ?? []) as Omit<CatalogRow, 'saves' | 'ups' | 'downs' | 'trips'>[]).map((r) => ({
      placeKey: `${r.city_key}/${r.slug}`,
      name: r.name,
      category: r.category,
      subtype: r.subtype ?? undefined,
      location: r.location ?? undefined,
      googlePlaceId: r.google_place_id ?? undefined,
      saves: 0,
      ups: 0,
      downs: 0,
      trips: 0,
    })),
  };
}

/**
 * Stored photos of these places (place_photos_for in scale-page-reads.sql), into the store. Before that SQL
 * has run, falls back to loading every stored photo once.
 */
let allPhotosFallback: Promise<void> | null = null;
export async function loadPlacePhotosFor(keys: string[]) {
  if (!supabase || !keys.length) return;
  const out: Record<string, store.PlacePhoto> = {};
  for (let i = 0; i < keys.length; i += 300) {
    const { data, error } = await db().rpc('place_photos_for', { p_keys: keys.slice(i, i + 300) });
    if (error) {
      if (/function|schema cache|does not exist/i.test(error.message)) return (allPhotosFallback ??= loadPlacePhotos());
      throw new Error(error.message);
    }
    for (const r of (data ?? []) as { city_key: string; slug: string; photo_url: string; photo_credit: string | null; photo_link: string | null }[]) {
      out[`${r.city_key}/${r.slug}`] = { url: r.photo_url, credit: r.photo_credit ?? undefined, link: r.photo_link ?? undefined };
    }
  }
  store.cachePlacePhotos(out, false);
}

/** Loads every stored place photo (places.photo_url): admin photo tools only. Quietly empty until place-photos.sql has been run. */
export async function loadPlacePhotos() {
  const out: Record<string, store.PlacePhoto> = {};
  if (supabase) {
    type Row = { city_key: string; slug: string; photo_url: string; photo_credit: string | null; photo_link: string | null };
    for (let from = 0; from < 20000; from += 1000) {
      const { data, error } = await db()
        .from('places')
        .select('city_key, slug, photo_url, photo_credit, photo_link')
        .not('photo_url', 'is', null)
        .order('city_key')
        .order('slug')
        .range(from, from + 999);
      if (error) break; // Column not added yet: cards look photos up themselves.
      for (const r of (data ?? []) as Row[]) {
        out[`${r.city_key}/${r.slug}`] = { url: r.photo_url, credit: r.photo_credit ?? undefined, link: r.photo_link ?? undefined };
      }
      if ((data ?? []).length < 1000) break;
    }
  }
  store.cachePlacePhotos(out);
}

/**
 * When each place was last looked up for a photo, and how many times (place-photo-checks.sql): admin photo
 * tools only. Null until that SQL has been run, so the tool treats every place without a photo as new.
 */
export async function loadPhotoChecks(): Promise<Record<string, { at: string; count: number }> | null> {
  if (!supabase) return null;
  const out: Record<string, { at: string; count: number }> = {};
  type Row = { city_key: string; slug: string; photo_checked_at: string; photo_checks: number };
  for (let from = 0; from < 200000; from += 1000) {
    const { data, error } = await db()
      .from('places')
      .select('city_key, slug, photo_checked_at, photo_checks')
      .is('photo_url', null)
      .not('photo_checked_at', 'is', null)
      .order('city_key')
      .order('slug')
      .range(from, from + 999);
    if (error) {
      if (/photo_check/.test(error.message)) return null;
      throw new Error(error.message);
    }
    for (const r of (data ?? []) as Row[]) out[`${r.city_key}/${r.slug}`] = { at: r.photo_checked_at, count: r.photo_checks };
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

/** Admin only: records that these places ("city/slug" keys) were looked up for a photo just now, found or not. */
export async function notePhotoChecks(keys: string[]): Promise<void> {
  if (!supabase || !keys.length) return;
  for (let i = 0; i < keys.length; i += 500) {
    const { error } = await db().rpc('admin_note_photo_checks', { p_keys: keys.slice(i, i + 500) });
    if (error) throw new Error(/admin_note_photo_checks|schema cache/.test(error.message) ? 'Run place-photo-checks.sql in Supabase first.' : error.message);
  }
}

/**
 * When each place with a photo was last checked for its own Wikipedia article's photo, and how many times
 * (wiki-photo-checks.sql): admin photo tools only. Null until that SQL has been run.
 */
export async function loadWikiChecks(): Promise<Record<string, { at: string; count: number }> | null> {
  if (!supabase) return null;
  const out: Record<string, { at: string; count: number }> = {};
  type Row = { city_key: string; slug: string; wiki_checked_at: string; wiki_checks: number };
  for (let from = 0; from < 200000; from += 1000) {
    const { data, error } = await db()
      .from('places')
      .select('city_key, slug, wiki_checked_at, wiki_checks')
      .not('photo_url', 'is', null)
      .not('wiki_checked_at', 'is', null)
      .order('city_key')
      .order('slug')
      .range(from, from + 999);
    if (error) {
      if (/wiki_check/.test(error.message)) return null;
      throw new Error(error.message);
    }
    for (const r of (data ?? []) as Row[]) out[`${r.city_key}/${r.slug}`] = { at: r.wiki_checked_at, count: r.wiki_checks };
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

/** Admin only: records that these places ("city/slug" keys) were just checked for their own Wikipedia photo. */
export async function noteWikiChecks(keys: string[]): Promise<void> {
  if (!supabase || !keys.length) return;
  for (let i = 0; i < keys.length; i += 500) {
    const { error } = await db().rpc('admin_note_wiki_checks', { p_keys: keys.slice(i, i + 500) });
    if (error) throw new Error(/admin_note_wiki_checks|schema cache/.test(error.message) ? 'Run wiki-photo-checks.sql in Supabase first.' : error.message);
  }
}

/**
 * Stores a photo found for a place, so it's looked up only once. Fills in places that have no photo yet;
 * with `upgrade`, a place's own Wikipedia lead photo also replaces a Commons or Flickr photo the site found
 * itself (wikipedia-lead-photos.sql; admin picks are never replaced). The database accepts free hosts only. Best effort: signed-out visitors just keep it for the visit.
 */
export async function savePlacePhoto(
  p: Omit<PlaceToRemember, 'googlePlaceId'>,
  photo: store.PlacePhoto,
  opts?: { upgrade?: boolean },
): Promise<void> {
  const before = store.getState().placePhotos?.[p.placeKey];
  if (before && !opts?.upgrade) return;
  if (opts?.upgrade) store.setPlacePhoto(p.placeKey, photo);
  else store.cachePlacePhotos({ [p.placeKey]: photo });
  if (!supabase || !store.selectCurrentUser(storeSnapshot())) return;
  const k = splitKey(p.placeKey);
  // The places table only takes https addresses of up to 600 characters: drop a link that isn't one rather
  // than have the database turn the whole photo down.
  const link = photo.link && /^https:\/\//.test(photo.link) && photo.link.length <= 600 ? photo.link : null;
  if (photo.url.length > 600) {
    store.setPlacePhoto(p.placeKey, before ?? null);
    throw new Error('Photo address is longer than the 600 characters the database keeps.');
  }
  const { error } = await db().rpc('set_place_photo', {
    p_city_key: k.city_key,
    p_slug: k.slug,
    p_name: p.name,
    p_category: p.category,
    p_subtype: p.subtype,
    p_location: p.location ?? null,
    p_photo_url: photo.url,
    p_photo_credit: photo.credit ?? null,
    p_photo_link: link,
  });
  if (error) {
    store.setPlacePhoto(p.placeKey, before ?? null); // Not saved: don't show it as stored.
    // Only a missing function means the SQL hasn't been run; anything else (a photo the table won't take,
    // a permission problem) is shown as the database said it.
    // Always with the database's own words, so the real cause is never hidden.
    throw new Error(missingFunction(error) ? `Run places.sql and place-photos.sql in Supabase first. (Database: ${error.message})` : error.message);
  }
}

/**
 * Admin only: sets, replaces or clears (photo null) a place's stored photo. Unlike savePlacePhoto it
 * overwrites, and accepts any https photo. Cleared places get a Wikipedia photo looked up again.
 */
export async function adminSetPlacePhoto(p: Omit<PlaceToRemember, 'googlePlaceId'>, photo: store.PlacePhoto | null, alsoKey?: string) {
  if (supabase) {
    const k = splitKey(p.placeKey);
    const { error } = await db().rpc('admin_set_place_photo', {
      p_city_key: k.city_key,
      p_slug: k.slug,
      p_name: p.name,
      p_category: p.category,
      p_subtype: p.subtype,
      p_location: p.location ?? null,
      p_photo_url: photo?.url ?? null,
      p_photo_credit: photo?.credit ?? null,
      p_photo_link: photo?.link ?? null,
    });
    if (error) throw new Error(missingFunction(error) ? 'Run site-content.sql in Supabase first (after places.sql and place-photos.sql).' : error.message);
  }
  for (const key of new Set([p.placeKey, alsoKey ?? p.placeKey])) store.setPlacePhoto(key, photo);
}

/** A photo someone added to a place page, waiting for an admin (place-photo-submissions.sql). */
export type PlacePhotoSubmission = {
  id: string;
  placeKey: string;
  placeName: string;
  location?: string;
  photoUrl: string;
  role: 'traveller' | 'owner';
  credit?: string;
  submittedBy: string;
  createdAt: string;
};

/**
 * Sends a photo for a place page: one the person took, or (role owner) one of their own business. It
 * shows once an admin approves it. The photo must already be uploaded to their own photo folder.
 */
export async function submitPlacePhoto(
  p: Omit<PlaceToRemember, 'googlePlaceId'>,
  photoUrl: string,
  role: 'traveller' | 'owner',
  credit: string,
): Promise<void> {
  if (!supabase) throw new Error('Adding photos needs the online version.');
  const k = splitKey(p.placeKey);
  const { error } = await db().from('place_photo_submissions').insert({
    city_key: k.city_key,
    slug: k.slug,
    place_name: p.name.trim().slice(0, 200),
    category: p.category,
    subtype: p.subtype,
    location: p.location ?? null,
    photo_url: photoUrl,
    role,
    credit: credit.trim().slice(0, 120) || null,
  });
  if (error) {
    if (/does not exist|could not find the table/i.test(error.message)) throw new Error('Run place-photo-submissions.sql in Supabase first.');
    if (/row-level security/i.test(error.message)) throw new Error('You have 20 photos waiting already. Try again once they have been checked.');
    throw new Error(error.message);
  }
}

/** Admin: photos waiting for a decision, oldest first. */
export async function loadPlacePhotoSubmissions(): Promise<PlacePhotoSubmission[]> {
  if (!supabase) return [];
  const { data, error } = await db()
    .from('place_photo_submissions')
    .select('id, city_key, slug, place_name, location, photo_url, role, credit, submitted_by, created_at')
    .eq('status', 'pending')
    .order('created_at')
    .limit(100);
  if (error) {
    if (/does not exist|could not find the table/i.test(error.message)) return [];
    throw new Error(error.message);
  }
  type Row = { id: string; city_key: string; slug: string; place_name: string; location: string | null; photo_url: string; role: 'traveller' | 'owner'; credit: string | null; submitted_by: string; created_at: string };
  return ((data ?? []) as Row[]).map((r) => ({
    id: r.id,
    placeKey: `${r.city_key}/${r.slug}`,
    placeName: r.place_name,
    location: r.location ?? undefined,
    photoUrl: r.photo_url,
    role: r.role,
    credit: r.credit ?? undefined,
    submittedBy: r.submitted_by,
    createdAt: r.created_at,
  }));
}

/** Admin: approve (it becomes the place's photo, credited) or reject a submitted photo. */
export async function reviewPlacePhoto(s: PlacePhotoSubmission, approve: boolean): Promise<void> {
  if (!supabase) return;
  const { error } = await db().rpc('admin_review_place_photo', { submission: s.id, approve });
  if (error) throw new Error(error.message);
  if (approve) store.setPlacePhoto(s.placeKey, { url: s.photoUrl, credit: s.credit });
}

/** Rates a place (1 to 5) with an optional short note, replacing your earlier rating. */
export async function ratePlace(place: PlaceToRemember, rating: number, note: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const clean = { rating: Math.max(1, Math.min(5, Math.round(rating))), note: note.trim().slice(0, 280) || null };
  let createdAt = new Date().toISOString();
  if (supabase) {
    await rememberPlace(place);
    const { data, error } = await db()
      .from('place_reviews')
      .upsert({ ...splitKey(place.placeKey), user_id: user.id, ...clean, updated_at: createdAt })
      .select('*')
      .single<PlaceReviewRow>();
    if (error && /relation|schema cache|does not exist/i.test(error.message)) throw new Error(NEEDS_PLACES_SQL);
    fail(error);
    if (data) createdAt = data.created_at;
  }
  store.putPlaceReview({ placeKey: place.placeKey, userId: user.id, rating: clean.rating, note: clean.note ?? undefined, createdAt });
}

/**
 * Your tip on a place: one short note per person per place, kept in place_reviews (its star rating is no
 * longer asked for, so new tips have none; an old rating on the same row is left as it was).
 */
export async function savePlaceTip(place: PlaceToRemember, text: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const note = text.trim().slice(0, 280);
  if (!note) throw new Error('Write a tip first.');
  const now = new Date().toISOString();
  const old = store.selectPlaceReviews(place.placeKey)(storeSnapshot()).find((r) => r.userId === user.id);
  let createdAt = old?.createdAt ?? now;
  if (supabase) {
    await rememberPlace(place);
    const { data, error } = await db()
      .from('place_reviews')
      .upsert({ ...splitKey(place.placeKey), user_id: user.id, note, updated_at: now })
      .select('*')
      .single<PlaceReviewRow>();
    if (error && /relation|schema cache|does not exist/i.test(error.message)) throw new Error(NEEDS_PLACES_SQL);
    if (error && /rating/i.test(error.message)) throw new Error('Tips need a quick database update first: run place-tips.sql in Supabase.');
    fail(error);
    if (data) createdAt = data.created_at;
  }
  store.putPlaceReview({ placeKey: place.placeKey, userId: user.id, rating: old?.rating ?? 0, note, createdAt });
}

/** Removes your tip. A row that still holds an old star rating keeps it, without the note. */
export async function deletePlaceTip(placeKey: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return;
  const old = store.selectPlaceReviews(placeKey)(storeSnapshot()).find((r) => r.userId === user.id);
  if (supabase) {
    const k = splitKey(placeKey);
    const rows = db().from('place_reviews');
    const res = old?.rating ? await rows.update({ note: null }).match({ ...k, user_id: user.id }) : await rows.delete().match({ ...k, user_id: user.id });
    fail(res.error);
  }
  if (old?.rating) store.putPlaceReview({ ...old, note: undefined });
  else store.removePlaceReview(placeKey, user.id);
}

export async function deletePlaceRating(placeKey: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return;
  if (supabase) {
    const k = splitKey(placeKey);
    fail((await db().from('place_reviews').delete().eq('city_key', k.city_key).eq('slug', k.slug).eq('user_id', user.id)).error);
  }
  store.removePlaceReview(placeKey, user.id);
  requestThingStats('place', placeKey, true);
}

/**
 * Loads someone's profile and the public trips they're on: ones they made and ones they joined.
 * Returns false if not found.
 */
export async function loadProfile(userId: string): Promise<boolean> {
  if (!supabase) return !!store.selectUser(userId)(storeSnapshot());
  const me = store.selectCurrentUser(storeSnapshot());
  const [rows, trips, joined] = await Promise.all([
    fetchProfiles([userId]),
    db().from('trips').select(TRIP_SELECT).eq('owner_id', userId).eq('visibility', 'public').order('created_at', { ascending: false }),
    db().from('trip_members').select('trip_id').eq('user_id', userId),
  ]);
  fail(trips.error);
  if (!rows[0]) return false;
  store.cacheUsers([toUser(rows[0], me?.id === userId ? me.email : '')]);
  cacheTripRows((trips.data ?? []) as TripRow[]);
  // Members of other people's trips are only readable for trips you can see, so this finds public ones.
  const joinedIds = (joined.data ?? []).map((r) => r.trip_id as string);
  if (joinedIds.length) {
    const { data } = await db().from('trips').select(TRIP_SELECT).in('id', joinedIds.slice(0, 200)).eq('visibility', 'public');
    cacheTripRows((data ?? []) as TripRow[]);
  }
  return true;
}

/** Finds who has a handle (for /u/<handle> links). Null when nobody does. */
export async function findUserByHandle(handle: string): Promise<string | null> {
  const h = handle.trim().replace(/^@/, '').toLowerCase();
  if (!h) return null;
  if (!supabase) return storeSnapshot().users.find((u) => u.username === h)?.id ?? null;
  if (noPublicProfileColumns) return null;
  const { data, error } = await db().from('profiles').select('id').eq('username', h).maybeSingle();
  if (missingColumn(error)) {
    noPublicProfileColumns = true;
    return null;
  }
  return (data?.id as string | undefined) ?? null;
}

/** True when nobody else has this handle yet. */
export async function handleAvailable(handle: string): Promise<boolean> {
  const id = await findUserByHandle(handle);
  return !id || id === store.selectCurrentUser(storeSnapshot())?.id;
}

/**
 * Someone's travel friends, for their profile. The database only answers when their profile settings
 * let you see it (profile_friends in public-profiles.sql). Empty before that SQL has run.
 */
export async function loadProfileFriends(userId: string): Promise<string[]> {
  if (!supabase) {
    return store.friendLists(store.selectFriendships(storeSnapshot()), userId).friends;
  }
  const { data, error } = await db().rpc('profile_friends', { uid: userId });
  if (error) return [];
  const ids = ((data ?? []) as (string | { profile_friends: string })[]).map((r) => (typeof r === 'string' ? r : r.profile_friends));
  const missing = ids.filter((id) => !store.selectUser(id)(storeSnapshot()));
  if (missing.length) store.cacheUsers((await fetchProfiles(missing)).map((r) => toUser(r)));
  return ids;
}

/** Loads the profiles (name, photo, plan, show-rank) of people we don't have yet, e.g. Q&A authors. */
export async function cacheAuthors(ids: string[]) {
  if (!supabase) return;
  const missing = [...new Set(ids)].filter((id) => id && !store.selectUser(id)(storeSnapshot()));
  if (missing.length) store.cacheUsers((await fetchProfiles(missing)).map((r) => toUser(r)));
}

// ---------- Following ----------

export async function setFollowing(userId: string, follow: boolean) {
  const me = store.selectCurrentUser(storeSnapshot());
  if (!me) throw new Error('Sign in first.');
  if (me.id === userId) return;
  if (!supabase) return store.setFollowing(userId, follow);
  store.setFollowing(userId, follow);
  const { error } = follow
    ? await db().from('follows').upsert({ follower_id: me.id, followee_id: userId }, { ignoreDuplicates: true })
    : await db().from('follows').delete().eq('follower_id', me.id).eq('followee_id', userId);
  if (error) {
    store.setFollowing(userId, !follow);
    if (/follows|schema cache|relation/i.test(error.message)) {
      throw new Error('Following needs a database update first: run follows.sql in the Supabase SQL Editor.');
    }
    fail(error);
  }
}

/** Who follows this person and whom they follow, with those people's profiles. Empty until follows.sql has run. */
export async function loadFollows(userId: string) {
  if (!supabase) return;
  const [followers, following] = await Promise.all([
    db().from('follows').select('follower_id').eq('followee_id', userId),
    db().from('follows').select('followee_id').eq('follower_id', userId),
  ]);
  if (followers.error || following.error) return;
  const followerIds = (followers.data ?? []).map((r) => r.follower_id as string);
  const followingIds = (following.data ?? []).map((r) => r.followee_id as string);
  store.cacheFollows(userId, followerIds, followingIds);
  const ids = [...new Set([...followerIds, ...followingIds])];
  if (ids.length) store.cacheUsers((await fetchProfiles(ids)).map((r) => toUser(r)));
}

/**
 * Follows for the people page: follower and following counts for these people, which of them the people you
 * follow follow ("followed by"), and your own followers and following (scale-rollups.sql). Never the whole graph.
 */
export async function loadPeopleFollows(ids: string[]) {
  if (!supabase) return;
  const want = [...new Set(ids)].slice(0, 500);
  const me = store.selectCurrentUser(storeSnapshot());
  const [counts, edges] = await Promise.all([
    want.length ? db().rpc('follow_counts', { p_ids: want }) : Promise.resolve({ data: [], error: null }),
    me && want.length ? db().rpc('followed_by_my_follows', { p_ids: want }) : Promise.resolve({ data: [], error: null }),
    me ? loadFollows(me.id) : undefined,
  ]);
  if (!counts.error) {
    const out: Record<string, { followers: number; following: number }> = {};
    for (const r of (counts.data ?? []) as { user_id: string; followers: number; following: number }[]) out[r.user_id] = { followers: r.followers, following: r.following };
    store.cacheFollowCounts(out);
  }
  if (!edges.error) {
    store.cacheFollowEdges(((edges.data ?? []) as { follower_id: string; followee_id: string }[]).map((r) => ({ follower: r.follower_id, followee: r.followee_id })));
  }
}

/** Travellers to browse on the people page: everyone with a profile, most recent first. */
export async function loadAllPeople() {
  if (!supabase) return;
  const latest = await db().from('profiles').select('id').order('created_at', { ascending: false }).limit(300);
  fail(latest.error);
  const rows = await fetchProfiles(((latest.data ?? []) as { id: string }[]).map((r) => r.id));
  store.cacheUsers(rows.map((r) => toUser(r)));
}

/**
 * Finds the traveller with exactly this email (20270106100000_find_by_email.sql): their id, with their profile loaded, or null
 * when no one visible has it. The email itself never comes back. Limited to 15 lookups a day.
 */
export async function findPersonByEmail(email: string): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await db().rpc('find_person_by_email', { p_email: email.trim().toLowerCase() });
  fail(error);
  const id = (data as string | null) ?? null;
  if (id) await loadPeople([id]);
  return id;
}

/** Full profiles of these people (travel styles, dreams…), for suggesting who to follow. */
export async function loadPeople(ids: string[]) {
  if (!supabase || !ids.length) return;
  const rows = await fetchProfiles(ids);
  store.cacheUsers(rows.map((r) => toUser(r)));
}

/** Plan changes will come from Stripe. Until then only demo mode can switch plans. */
export const canSwitchPlanInApp = !isSupabaseConfigured;
export function setPlan(plan: PlanId) {
  if (canSwitchPlanInApp) store.setPlan(plan);
}

// ---------- Trips ----------

/** Public trips per request, most liked first (Supabase returns at most 1,000 rows at a time). */
const PUBLIC_TRIPS_PAGE = 500;
/** A ceiling so Explore stays quick; Explore filters in the browser, so it needs every trip it shows. */
const PUBLIC_TRIPS_MAX = 5000;
/** Trips per itinerary request; keeps each response under Supabase's 1,000-row cap. */
const ITEMS_CHUNK = 30;

/** Loads every public trip (a page of 500 at a time) and their itineraries, for Explore. */
export async function loadPublicTrips() {
  if (!supabase) return;
  const rows: TripRow[] = [];
  for (let from = 0; from < PUBLIC_TRIPS_MAX; from += PUBLIC_TRIPS_PAGE) {
    const { data, error } = await db()
      .from('trips')
      .select(TRIP_SELECT)
      .eq('visibility', 'public')
      .order('like_count', { ascending: false })
      .order('id')
      .range(from, from + PUBLIC_TRIPS_PAGE - 1);
    fail(error);
    const page = (data ?? []) as TripRow[];
    rows.push(...page);
    cacheTripRows(page);
    if (page.length < PUBLIC_TRIPS_PAGE) break;
  }
  // The explorer filters on where trips go and what's in them, so it needs their itineraries too.
  await loadItemsFor(rows.map((r) => r.id));
}

export async function loadMyTrips() {
  if (!supabase) return;
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return;
  const { data: memberRows } = await db().from('trip_members').select('trip_id').eq('user_id', user.id);
  const ids = (memberRows ?? []).map((m) => m.trip_id as string);
  const filter = ids.length ? `owner_id.eq.${user.id},id.in.(${ids.join(',')})` : `owner_id.eq.${user.id}`;
  const { data, error } = await db().from('trips').select(TRIP_SELECT).or(filter).order('created_at', { ascending: false });
  fail(error);
  cacheTripRows((data ?? []) as TripRow[]);
}

/** Reads plans of some trips with their confirmation numbers (planners only), or without while that SQL hasn't run. */
async function itemsOf(tripIds: string[]) {
  const read = (cols: string) => db().from('itinerary_items').select(cols).in('trip_id', tripIds).returns<ItemRow[]>();
  const first = await read(ITEM_SELECT);
  return needsItemCodesSql(first.error) ? read(ITEM_SELECT_BASE) : first;
}

/** Loads the itineraries of trips already in the cache (e.g. to work out where your trips went). */
export async function loadItemsFor(tripIds: string[]) {
  if (!supabase || !tripIds.length) return;
  // Supabase returns at most 1,000 rows per request, so ask for a few dozen trips' items at a time.
  const chunks: string[][] = [];
  for (let i = 0; i < tripIds.length; i += ITEMS_CHUNK) chunks.push(tripIds.slice(i, i + ITEMS_CHUNK));
  const results = await Promise.all(chunks.map((ids) => itemsOf(ids)));
  const all: ItineraryItem[] = [];
  for (const { data, error } of results) {
    fail(error);
    all.push(...((data ?? []) as ItemRow[]).map(toItem));
  }
  const byTrip = new Map<string, ItineraryItem[]>(tripIds.map((id) => [id, []]));
  for (const item of all) byTrip.get(item.tripId)?.push(item);
  for (const [id, items] of byTrip) store.cacheTripItems(id, items);
}

/** Loads a trip, its itinerary and its planners. Returns false if it doesn't exist or isn't visible. */
export async function loadTrip(id: string): Promise<boolean> {
  if (!supabase) return !!store.selectTrip(id)(storeSnapshot());
  const { data, error } = await db().from('trips').select(TRIP_SELECT).eq('id', id).maybeSingle<TripRow>();
  if (error || !data) return false;
  cacheTripRows([data]);
  const memberIds = (data.trip_members ?? []).map((m) => m.user_id);
  const [{ data: items }, { data: people }] = await Promise.all([
    itemsOf([id]),
    memberIds.length
      ? db().from('profiles').select(PROFILE_BASIC).in('id', memberIds)
      : Promise.resolve({ data: [] as ProfileRow[] }),
  ]);
  store.cacheTripItems(id, ((items ?? []) as ItemRow[]).map(toItem));
  if (people?.length) store.cacheUsers((people as ProfileRow[]).map((p) => toUser(p)));
  return true;
}

export type TripPatch = store.TripPatch;

export async function createTrip(input: store.NewTrip): Promise<Trip> {
  if (!supabase) return store.createTrip(input);
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  // The id is made here so a retry can't make a second trip: phones (Safari) sometimes drop a request on
  // a stale connection ("TypeError: Load failed") or leave it hanging. Each try gets 12 seconds; if the
  // first one did save, the retry hits the same id and we read that trip back instead.
  const id = newUuid();
  const row = {
      id,
      owner_id: user.id,
      title: clip(input.title.trim(), LIMITS.tripTitle),
      visibility: input.visibility,
      cover_emoji: input.coverEmoji ?? '✈️',
      cover_url: input.coverUrl || null,
      destination: input.destination?.trim() || null,
      // Only sent when picked, so making a trip still works before trip-stages.sql has been run.
      ...(input.plannedStart ? { planned_start: input.plannedStart, planned_end: input.plannedEnd ?? input.plannedStart, start_date: input.plannedStart, end_date: input.plannedEnd ?? input.plannedStart } : {}),
      ...(input.roughMonth && !input.plannedStart ? { rough_month: input.roughMonth } : {}),
      ...(input.stage ? { stage: input.stage } : {}),
      ...(input.clientId ? { client_id: input.clientId } : {}),
    };
  let data: TripRow | null = null;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await db().from('trips').insert(row).select(TRIP_SELECT).abortSignal(AbortSignal.timeout(12_000)).single<TripRow>();
      if (res.error?.code === '23505' && attempt > 1) {
        // Saved on the try that dropped: read it back.
        const again = await db().from('trips').select(TRIP_SELECT).eq('id', id).single<TripRow>();
        fail(again.error);
        data = again.data;
      } else {
        // A dropped connection comes back as an error too (supabase-js turns fetch failures into one).
        if (res.error && attempt < 2 && isNetworkError(res.error.message)) continue;
        fail(res.error);
        data = res.data;
      }
      break;
    } catch (e) {
      if (attempt < 2 && isNetworkError((e as Error).message)) continue;
      throw isNetworkError((e as Error).message) ? new Error('Couldn\u2019t reach the server. Check your connection and try again.') : e;
    }
  }
  cacheTripRows([data!]);
  trackEvent('create_trip');
  return toTrip(data!);
}

/** A fetch that never got an answer (Safari "Load failed", Chrome "Failed to fetch", a timeout or abort). */
const isNetworkError = (m: string) => /load failed|failed to fetch|network|timed? ?out|abort/i.test(m);

/** A random UUID (crypto.randomUUID where there is one, else built from getRandomValues). */
function newUuid(): string {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export async function updateTrip(id: string, patch: TripPatch) {
  if (!supabase) return store.updateTrip(id, patch);
  const { data, error } = await db()
    .from('trips')
    .update({
      title: patch.title === undefined ? undefined : clip(patch.title.trim(), LIMITS.tripTitle),
      visibility: patch.visibility,
      cover_emoji: patch.coverEmoji,
      cover_url: patch.coverUrl === undefined ? undefined : patch.coverUrl || null,
      is_template: patch.isTemplate,
      archived_at: patch.archived === undefined ? undefined : patch.archived ? new Date().toISOString() : null,
      // 'stage' in patch with undefined means "back to automatic".
      stage: 'stage' in patch ? patch.stage ?? null : undefined,
      // Same for dates: present but undefined clears them. The database works out start/end from these plus the plans.
      planned_start: 'plannedStart' in patch ? patch.plannedStart ?? null : undefined,
      planned_end: 'plannedEnd' in patch ? patch.plannedEnd ?? null : undefined,
      rough_month: 'roughMonth' in patch ? patch.roughMonth ?? null : undefined,
      client_id: 'clientId' in patch ? patch.clientId ?? null : undefined,
    })
    .eq('id', id)
    .select(TRIP_SELECT)
    .single<TripRow>();
  fail(error);
  cacheTripRows([data!]);
  queueExploreFacts(id);
}

export async function deleteTrip(id: string) {
  if (!supabase) return store.deleteTrip(id);
  await removeAttachmentFiles(id);
  const { error } = await db().from('trips').delete().eq('id', id);
  fail(error);
  store.uncacheTrip(id);
}

export async function copyTrip(sourceId: string): Promise<string> {
  if (!supabase) return store.copyTrip(sourceId).id;
  const { data, error } = await db().rpc('copy_trip', { source: sourceId });
  fail(error);
  const newId = data as string;
  await Promise.all([loadTrip(newId), loadTrip(sourceId)]);
  queueExploreFacts(newId);
  return newId;
}

/**
 * Pro planners: a new private trip from one of your templates, every day moved so it starts on `startOn`
 * (null keeps the template's dates). Booking codes aren't copied.
 */
export async function startFromTemplate(sourceId: string, title: string, startOn: string | null): Promise<string> {
  if (!supabase) return store.startFromTemplate(sourceId, title, startOn).id;
  const { data, error } = await db().rpc('use_template', { source: sourceId, new_title: title, start_on: startOn });
  if (error && /use_template|schema cache/.test(error.message)) throw new Error('Templates need a database update first: run pro-planners.sql.');
  fail(error);
  const newId = data as string;
  await loadTrip(newId);
  return newId;
}

export async function toggleLike(tripId: string) {
  if (!supabase) return store.toggleLike(tripId);
  const snapshot = storeSnapshot();
  const user = store.selectCurrentUser(snapshot);
  if (!user) throw new Error('Sign in first.');
  const liked = store.selectLiked(tripId)(snapshot);
  store.cacheLike(tripId, !liked); // optimistic
  const { error } = liked
    ? await db().from('trip_likes').delete().eq('trip_id', tripId).eq('user_id', user.id)
    : await db().from('trip_likes').insert({ trip_id: tripId, user_id: user.id });
  if (error) {
    store.cacheLike(tripId, liked);
    fail(error);
  }
}

// ---------- Trips you've hearted ----------

/** Loads the trips you've hearted (ones you can still see), for My travel → Liked. */
export async function loadLikedTrips() {
  if (!supabase) return;
  const ids = store.getState().likedTripIds;
  if (!ids.length) return;
  const { data, error } = await db().from('trips').select(TRIP_SELECT).in('id', ids);
  fail(error);
  cacheTripRows((data ?? []) as TripRow[]);
}

// ---------- Co-planners ----------

export async function inviteMember(tripId: string, email: string) {
  if (!supabase) return void store.inviteMember(tripId, email);
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Enter a valid email address.');
  const { error } = await db().rpc('invite_member', { trip: tripId, email: email.trim() });
  fail(error);
  await loadTrip(tripId);
}

/**
 * Can people be added to this trip? Yes when someone planning it is on a paid plan (paid-invites.sql).
 * Demo mode and databases without that SQL check the signed-in person's own plan.
 */
export async function tripCanInvite(tripId: string): Promise<boolean> {
  const me = store.selectCurrentUser(storeSnapshot());
  if (!supabase) return canInviteOnPlan(me?.plan);
  const { data, error } = await db().rpc('trip_can_invite', { trip: tripId });
  if (error) return canInviteOnPlan(me?.plan) || /function|schema cache/i.test(error.message);
  return data === true;
}

/**
 * How many people are on a trip and how many its plan allows (trip-people-cap.sql). cap null = no limit.
 * Counts the owner and everyone except "Can't make it", plus email invites still waiting.
 * Demo mode and databases without that SQL count from the trip itself with the owner's plan.
 */
export async function tripPeople(trip: Trip): Promise<{ count: number; cap: number | null }> {
  const local = () => {
    const owner = store.selectUser(trip.ownerId)(storeSnapshot());
    const counted = 1 + membersOf(trip).filter((m) => m.rsvp !== 'no').length;
    return { count: counted, cap: owner ? PEOPLE_CAP[owner.plan] : null };
  };
  if (!supabase) return local();
  const { data, error } = await db().rpc('trip_people', { trip: trip.id });
  if (error || !data) return { count: local().count, cap: null };
  return data as { count: number; cap: number | null };
}

/** What the trip's invite link makes people who join through it (planners can read it). */
export async function getInviteRole(tripId: string): Promise<TripRole> {
  if (!supabase) return store.inviteRole(tripId);
  const { data, error } = await db().rpc('invite_role', { trip: tripId });
  // Before trip-contributors.sql every link made planners.
  if (error && /function|schema cache/i.test(error.message)) return 'planner';
  fail(error);
  return (data as TripRole) ?? 'planner';
}

/** Owner only: what the invite link makes people (planner, contributor or viewer). */
export async function setInviteRole(tripId: string, role: TripRole) {
  if (!supabase) return store.setInviteRole(tripId, role);
  const { error } = await db().rpc('set_invite_role', { trip: tripId, role });
  if (error && /function|schema cache/i.test(error.message)) throw new Error(NEEDS_ROLES_SQL);
  fail(error);
}

const NEEDS_ROLES_SQL = 'Contributors need a database update first: run trip-contributors.sql in the Supabase SQL Editor.';

/** The link that lets someone join this trip as a co-planner. `reset` makes the old link stop working. */
export async function getInviteCode(tripId: string, reset = false): Promise<string> {
  if (!supabase) return store.inviteCode(tripId, reset);
  const { data, error } = await db().rpc('get_invite_code', { trip: tripId, reset });
  fail(error);
  return data as string;
}

export type InvitePreview = {
  tripId: string;
  title: string;
  coverUrl?: string;
  coverEmoji: string;
  ownerName: string;
  startDate: string | null;
  endDate: string | null;
  planners: number;
  /** What joining through this link makes you. */
  linkRole: TripRole;
};

/** What the join page shows: works for anyone holding the link, signed in or not. */
export async function previewInvite(code: string): Promise<InvitePreview | null> {
  if (!supabase) {
    const tripId = store.tripIdForInvite(code);
    const snapshot = storeSnapshot();
    const trip = tripId ? store.selectTrip(tripId)(snapshot) : null;
    if (!trip) return null;
    const owner = store.selectUser(trip.ownerId)(snapshot);
    return {
      tripId: trip.id,
      title: trip.title,
      coverUrl: trip.coverUrl,
      coverEmoji: trip.coverEmoji,
      ownerName: owner?.name ?? 'Someone',
      startDate: trip.startDate,
      endDate: trip.endDate,
      planners: 1 + trip.memberIds.length,
      linkRole: store.inviteRole(trip.id),
    };
  }
  const { data, error } = await db().rpc('preview_invite', { code });
  fail(error);
  const row = (data as Record<string, unknown>[] | null)?.[0];
  if (!row) return null;
  return {
    tripId: row.trip_id as string,
    title: row.title as string,
    coverUrl: (row.cover_url as string | null) ?? undefined,
    coverEmoji: row.cover_emoji as string,
    ownerName: row.owner_name as string,
    startDate: row.start_date as string | null,
    endDate: row.end_date as string | null,
    planners: row.planners as number,
    linkRole: ((row.link_role as TripRole | null) ?? 'planner'),
  };
}

/** Joins the trip behind an invite code and returns its id. */
export async function joinTrip(code: string): Promise<string> {
  if (!supabase) return store.joinTrip(code);
  const { data, error } = await db().rpc('join_trip', { code });
  fail(error);
  const tripId = data as string;
  await loadTrip(tripId);
  return tripId;
}

/**
 * Keeps an open trip in sync with co-planners: reloads it when anyone changes its items, details or
 * members, and reports who else has it open right now. Returns a function that stops listening.
 */
export function watchTrip(tripId: string, onPresence: (names: string[]) => void): () => void {
  if (!supabase) return () => {};
  // One channel per trip however many trip pages are open (see live-channels.ts); each page gets the
  // presence list, including the latest one straight away if the channel was already open.
  const watchers = (presenceWatchers.get(tripId) ?? presenceWatchers.set(tripId, new Set()).get(tripId))!;
  watchers.add(onPresence);
  const seen = lastPresence.get(tripId);
  if (seen) onPresence(seen);
  const stop = watchChannel(`trip:${tripId}`, (client) => {
    const me = store.selectCurrentUser(storeSnapshot());
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void loadTrip(tripId), 300);
    };
    let channel = client.channel(`trip:${tripId}`, { config: { presence: { key: me?.id ?? 'viewer' } } });
    // Changes come by Broadcast (watchTripChanges below) once live-broadcast.sql has run; until then, here.
    if (!liveBroadcast()) {
      channel = channel
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'itinerary_items', filter: `trip_id=eq.${tripId}` }, reload)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'itinerary_items', filter: `trip_id=eq.${tripId}` }, reload)
        // Supabase can't filter delete events and only sends the deleted row's id, so check it against this trip.
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'itinerary_items' }, (p) => {
          const id = p.old && 'id' in p.old ? String(p.old.id) : '';
          if (id && store.selectItems(tripId)(storeSnapshot()).some((i) => i.id === id)) {
            store.uncacheItem(id);
            reload();
          }
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'trips', filter: `id=eq.${tripId}` }, reload)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${tripId}` }, reload);
    }
    channel = channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<{ name: string; id: string }>();
        const names = [
          ...new Set(
            Object.values(state)
              .flat()
              .filter((p) => p.id && p.id !== me?.id)
              .map((p) => p.name),
          ),
        ];
        lastPresence.set(tripId, names);
        presenceWatchers.get(tripId)?.forEach((l) => l(names));
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && me) void channel.track({ id: me.id, name: me.name.split(' ')[0] });
      });
    return channel;
  });
  // Plans, the trip and its members, by Broadcast (a no-op until live-broadcast.sql has run).
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stopLive = onLive(`trip-view:${tripId}`, (c) => {
    if (c.table === 'itinerary_items' && c.op === 'delete') c.ids?.forEach((id) => id && store.uncacheItem(id));
    clearTimeout(timer);
    timer = setTimeout(() => void loadTrip(tripId), 300);
  });
  return () => {
    stop();
    stopLive();
    clearTimeout(timer);
    watchers.delete(onPresence);
    if (!watchers.size) {
      presenceWatchers.delete(tripId);
      lastPresence.delete(tripId);
    }
  };
}

/** Who else has each trip open: the pages listening, and the latest list (for a page that opens later). */
const presenceWatchers = new Map<string, Set<(names: string[]) => void>>();
const lastPresence = new Map<string, string[]>();

export async function removeMember(tripId: string, userId: string) {
  if (!supabase) return store.removeMember(tripId, userId);
  const { error } = await db().from('trip_members').delete().eq('trip_id', tripId).eq('user_id', userId);
  fail(error);
  await loadTrip(tripId);
}

// ---------- Group trips: roles and RSVPs (travel-friends.sql) ----------

/** Turns "function not found" into a pointer at the SQL file that adds it. */
function failGroup(error: { message: string } | null) {
  // Before trip-contributors.sql the database only knows planners and viewers.
  if (error && /Unknown role|role_check/i.test(error.message)) throw new Error(NEEDS_ROLES_SQL);
  if (error && /function|schema cache|does not exist|column/i.test(error.message)) {
    throw new Error('This needs a database update first: run travel-friends.sql in the Supabase SQL Editor.');
  }
  fail(error);
}

/** Adds people to a trip as invited (they answer Going, Maybe or Can't make it). */
export async function addTripPeople(tripId: string, userIds: string[], role: TripRole = 'planner') {
  if (!userIds.length) return;
  if (!supabase) return store.addPeople(tripId, userIds, role);
  const { error } = await db().rpc('add_trip_people', { trip: tripId, people: userIds, role });
  if (error && /function|schema cache/i.test(error.message)) {
    // Before travel-friends.sql: the owner can still add people directly, as co-planners.
    const plain = await db().from('trip_members').upsert(userIds.map((user_id) => ({ trip_id: tripId, user_id })), { ignoreDuplicates: true });
    fail(plain.error);
  } else failGroup(error);
  await loadTrip(tripId);
}

/** Your answer to a trip invite. */
export async function setRsvp(tripId: string, rsvp: Exclude<Rsvp, 'invited'>) {
  if (!supabase) return store.setRsvp(tripId, rsvp);
  failGroup((await db().rpc('set_rsvp', { trip: tripId, rsvp })).error);
  await loadTrip(tripId);
}

/** Owner only: make someone a planner (changes everything), a contributor (adds ideas, votes) or a viewer. */
export async function setMemberRole(tripId: string, userId: string, role: TripRole) {
  if (!supabase) return store.setMemberRole(tripId, userId, role);
  failGroup((await db().rpc('set_member_role', { trip: tripId, member: userId, role })).error);
  await loadTrip(tripId);
}

export type EmailInviteResult = { email: string; status: 'existing' | 'invited'; code?: string };

/**
 * Invites someone by email, optionally to a trip. Someone with an account gets a travel friend request
 * (and is added to the trip as invited) straight away. Someone without one gets a link to send them:
 * when they sign up with that email they're connected automatically.
 */
export async function inviteByEmail(email: string, tripId?: string, role: TripRole = 'planner'): Promise<EmailInviteResult> {
  const addr = email.trim().toLowerCase();
  if (!supabase) return { email: addr, ...store.inviteByEmail(addr, tripId, role) };
  const { data, error } = await db().rpc('invite_by_email', { email: addr, trip: tripId ?? null, role });
  failGroup(error);
  const r = data as { status: 'existing' | 'invited'; code?: string };
  if (tripId) await loadTrip(tripId);
  if (r.status === 'existing') await loadFriends();
  return { email: addr, status: r.status, code: r.code };
}

// ---------- Travel friends (travel-friends.sql) ----------

/** Your travel friends and requests, with those people's profiles. Empty until travel-friends.sql has run. */
export async function loadFriends() {
  if (!supabase) return;
  const me = store.selectCurrentUser(storeSnapshot());
  if (!me) return;
  const { data, error } = await db().from('friendships').select('requester_id, addressee_id, status');
  if (error) return;
  const list = (data ?? []).map((r) => ({
    from: r.requester_id as string,
    to: r.addressee_id as string,
    status: r.status as 'pending' | 'accepted',
  }));
  const ids = [...new Set(list.map((f) => (f.from === me.id ? f.to : f.from)))];
  if (ids.length) store.cacheUsers((await fetchProfiles(ids)).map((r) => toUser(r)));
  store.cacheFriendships(list);
}

/** Ask someone to be travel friends; if they already asked you, you're friends now. */
export async function requestFriend(userId: string) {
  if (!supabase) return void store.requestFriend(userId);
  failGroup((await db().rpc('request_friend', { other: userId })).error);
  await loadFriends();
}

export async function respondFriend(userId: string, accept: boolean) {
  if (!supabase) return store.respondFriend(userId, accept);
  failGroup((await db().rpc('respond_friend', { other: userId, accept })).error);
  await loadFriends();
}

/** Unfriend, or cancel a request you sent. */
export async function removeFriend(userId: string) {
  const me = store.selectCurrentUser(storeSnapshot());
  if (!me) throw new Error('Sign in first.');
  if (!supabase) return store.removeFriend(userId);
  const { error } = await db()
    .from('friendships')
    .delete()
    .or(`and(requester_id.eq.${me.id},addressee_id.eq.${userId}),and(requester_id.eq.${userId},addressee_id.eq.${me.id})`);
  fail(error);
  await loadFriends();
}

/** Your personal "be my travel friend" link code. `reset` makes the old link stop working. */
export async function friendLink(reset = false): Promise<string> {
  if (!supabase) return store.friendLinkCode(reset);
  const { data, error } = await db().rpc('friend_link', { reset });
  failGroup(error);
  return data as string;
}

export type FriendInvitePreview = {
  inviterId: string;
  inviterName: string;
  inviterAvatar?: string;
  tripId?: string;
  tripTitle?: string;
  coverUrl?: string;
  coverEmoji?: string;
};

/** What the invite page shows: works for anyone holding the link, signed in or not. */
export async function previewFriendInvite(code: string): Promise<FriendInvitePreview | null> {
  if (!supabase) {
    const inv = store.friendInviteFor(code);
    if (!inv) return null;
    const snap = storeSnapshot();
    const who = store.selectUser(inv.from)(snap);
    const trip = inv.tripId ? store.selectTrip(inv.tripId)(snap) : null;
    return {
      inviterId: inv.from,
      inviterName: who?.name ?? 'Someone',
      inviterAvatar: who?.avatarUrl,
      tripId: trip?.id,
      tripTitle: trip?.title,
      coverUrl: trip?.coverUrl,
      coverEmoji: trip?.coverEmoji,
    };
  }
  const { data, error } = await db().rpc('preview_friend_invite', { code });
  if (error) return null;
  const row = (data as Record<string, string | null>[] | null)?.[0];
  if (!row) return null;
  return {
    inviterId: row.inviter_id!,
    inviterName: row.inviter_name ?? 'Someone',
    inviterAvatar: row.inviter_avatar ?? undefined,
    tripId: row.trip_id ?? undefined,
    tripTitle: row.trip_title ?? undefined,
    coverUrl: row.cover_url ?? undefined,
    coverEmoji: row.cover_emoji ?? undefined,
  };
}

/** Accepts an invite link: you and whoever sent it become travel friends (and you join their trip). */
export async function acceptFriendInvite(code: string): Promise<string | null> {
  if (!supabase) return store.acceptFriendInvite(code);
  const { data, error } = await db().rpc('accept_friend_invite', { code });
  failGroup(error);
  await loadFriends();
  const tripId = (data as string | null) ?? null;
  if (tripId) await loadTrip(tripId);
  return tripId;
}

// ---------- Trip chat (trip-chat.sql) ----------

type CommentRow = { id: string; trip_id: string; item_id: string | null; parent_id?: string | null; user_id: string; body: string; created_at: string };
const toComment = (r: CommentRow): TripComment => ({
  id: r.id,
  tripId: r.trip_id,
  itemId: r.item_id ?? undefined,
  parentId: r.parent_id ?? undefined,
  userId: r.user_id,
  body: r.body,
  createdAt: r.created_at,
});

/** Loads a trip's chat and when you last read it. Returns false if chat isn't set up yet (trip-chat.sql). */
export async function loadComments(tripId: string): Promise<boolean> {
  if (!supabase) return true;
  const me = store.selectCurrentUser(storeSnapshot());
  const [msgs, read] = await Promise.all([
    db().from('trip_comments').select('*').eq('trip_id', tripId).order('created_at').limit(500),
    me ? db().from('trip_comment_reads').select('read_at').eq('trip_id', tripId).eq('user_id', me.id).maybeSingle() : null,
  ]);
  if (msgs.error) return false;
  const list = ((msgs.data ?? []) as CommentRow[]).map(toComment);
  const people = [...new Set(list.map((c) => c.userId))].filter((id) => !store.selectUser(id)(storeSnapshot()));
  if (people.length) store.cacheUsers((await fetchProfiles(people)).map((r) => toUser(r)));
  store.cacheComments(tripId, list);
  if (me && read?.data?.read_at) store.cacheCommentRead(tripId, read.data.read_at as string);
  return true;
}

/** Posts a message, or a reply in the thread under `parentId` (replies are one level deep). */
export async function postComment(tripId: string, body: string, itemId?: string, parentId?: string) {
  const text = clip(body.trim(), LIMITS.chat);
  if (!text) return;
  if (!supabase) return void store.addComment(tripId, text, itemId, parentId);
  const me = store.selectCurrentUser(storeSnapshot());
  if (!me) throw new Error('Sign in first.');
  const { data, error } = await db()
    .from('trip_comments')
    .insert({ trip_id: tripId, item_id: itemId ?? null, user_id: me.id, body: text, ...(parentId ? { parent_id: parentId } : {}) })
    .select('*')
    .single<CommentRow>();
  if (error && parentId && /parent_id/i.test(error.message)) {
    throw new Error('Replies need a database update first: run comment-replies.sql in the Supabase SQL Editor.');
  }
  if (error && /trip_comments|schema cache|relation/i.test(error.message)) {
    throw new Error('Chat needs a database update first: run trip-chat.sql in the Supabase SQL Editor.');
  }
  fail(error);
  store.putComment(toComment(data!));
}

export async function deleteComment(tripId: string, id: string) {
  if (supabase) fail((await db().from('trip_comments').delete().eq('id', id)).error);
  store.removeComment(tripId, id);
}

/** Marks the chat read (so the unread count clears) for you, here and on the server. */
export async function markCommentsRead(tripId: string) {
  store.markCommentsRead(tripId);
  const me = store.selectCurrentUser(storeSnapshot());
  if (!supabase || !me) return;
  await db().from('trip_comment_reads').upsert({ trip_id: tripId, user_id: me.id, read_at: new Date().toISOString() });
}

/** Unread chat messages on each of your trips, for My travel. */
export async function loadUnreadComments() {
  // Signed out there are none (the call only answered 401 on every page). The header and My travel both
  // ask at once: share one call.
  if (!supabase || !store.selectCurrentUser(storeSnapshot())) return;
  unreadLoad ??= loadUnreadNow().finally(() => (unreadLoad = null));
  return unreadLoad;
}
let unreadLoad: Promise<void> | null = null;
async function loadUnreadNow() {
  const { data, error } = await db().rpc('unread_trip_comments');
  if (error) return;
  // trip-chat-mentions.sql adds the mentions column; before it's run there are none.
  const rows = (data ?? []) as { trip_id: string; unread: number; mentions?: number }[];
  store.cacheUnread(
    Object.fromEntries(rows.map((r) => [r.trip_id, r.unread])),
    Object.fromEntries(rows.map((r) => [r.trip_id, r.mentions ?? 0])),
  );
}

/** New messages arrive live while the trip is open. Returns a function that stops listening. */
export function watchComments(tripId: string): () => void {
  const fresh = (row: CommentRow) => {
    const c = toComment(row);
    if (!store.selectUser(c.userId)(storeSnapshot())) void loadPeople([c.userId]);
    store.putComment(c);
  };
  return liveOr(
    `trip-members:${tripId}`,
    (c) => {
      if (c.table !== 'trip_comments') return;
      if (c.op === 'insert' && c.new) fresh(c.new as CommentRow);
      if (c.op === 'delete') c.ids?.forEach((id) => id && store.removeComment(tripId, id));
    },
    () => watchCommentsOld(tripId, fresh),
  );
}

/** Before live-broadcast.sql: Postgres Changes. */
function watchCommentsOld(tripId: string, fresh: (row: CommentRow) => void): () => void {
  return watchChannel(`chat:${tripId}`, (client) =>
    client
      .channel(`chat:${tripId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'trip_comments', filter: `trip_id=eq.${tripId}` }, (p) => fresh(p.new as CommentRow))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trip_comments' }, (p) => {
        const id = p.old && 'id' in p.old ? String(p.old.id) : '';
        if (id) store.removeComment(tripId, id);
      })
      .subscribe(),
  );
}

// ---------- Itinerary ----------

/** Typed text in a plan, cut to the limits the database holds it to (auto-filled names can run long). */
function clipDetails(d: ItemDetails): ItemDetails {
  const out: ItemDetails = { ...d };
  const cut = (k: 'from' | 'to' | 'location' | 'airline' | 'placeName' | 'confirmation' | 'notes' | 'flightNumber', max: number) => {
    const v = out[k];
    if (typeof v === 'string') out[k] = clip(v, max);
  };
  for (const k of ['from', 'to', 'location', 'airline', 'placeName'] as const) cut(k, LIMITS.itemPlace);
  cut('confirmation', LIMITS.confirmation);
  cut('flightNumber', LIMITS.flightNumber);
  cut('notes', LIMITS.itemNotes);
  // The number is kept apart from details (item-private-codes.sql), and a save without one leaves it as
  // it was. So a planner clearing it has to say so with an empty value.
  if (out.hasConfirmation && !out.confirmation?.trim()) out.confirmation = '';
  delete out.hasConfirmation;
  return out;
}

const itemRow = (input: NewItem) => ({
  category: input.category,
  subtype: input.subtype,
  title: clip(input.title.trim(), LIMITS.itemTitle),
  day: input.day,
  sort_time: input.time,
  details: clipDetails(input.details),
});

/** Adds an item and returns its id. */
export async function addItem(tripId: string, input: NewItem): Promise<string> {
  if (!supabase) return store.addItem(tripId, input).id;
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const { data, error } = await db()
    .from('itinerary_items')
    .insert({ ...itemRow(input), trip_id: tripId, created_by: user.id })
    .select('id')
    .single();
  fail(error);
  void sharePickedPlace(input);
  queueExploreFacts(tripId);
  // The place's or lounge's "in N trips" just went up.
  if (input.details.loungeId) requestThingStats('lounge', input.details.loungeId, true);
  else if (input.category === 'stay' || input.category === 'activity') {
    const key = itemPlaceKey(input);
    if (key) requestThingStats('place', key, true);
  }
  await loadTrip(tripId);
  return (data as { id: string }).id;
}

/**
 * An item picked from Google's suggestions is a real public place, so it joins the shared places table
 * (just its name, town, type and Google id). Typed-in items and everyday stops stay private to their trip.
 */
function sharePickedPlace(input: NewItem) {
  const gid = input.details.googlePlaceId;
  if (!gid || (input.category !== 'stay' && input.category !== 'activity')) return;
  // Everyday stops (a barber, the gym) stay on the trip but out of the shared table.
  if (!itemIsListed(input)) return;
  const placeKey = itemPlaceKey(input);
  const name = itemPlaceName(input);
  if (!placeKey || !name) return;
  return rememberPlace({
    placeKey,
    name,
    category: input.category,
    subtype: input.subtype,
    location: input.details.location,
    googlePlaceId: gid,
  }).catch(() => undefined);
}

export async function updateItem(tripId: string, id: string, input: NewItem) {
  if (!supabase) return store.updateItem(id, input);
  const { error } = await db().from('itinerary_items').update(itemRow(input)).eq('id', id);
  fail(error);
  void sharePickedPlace(input);
  await loadTrip(tripId);
  queueExploreFacts(tripId);
}

export async function deleteItem(tripId: string, id: string) {
  if (!supabase) return store.deleteItem(id);
  await removeAttachmentFiles(tripId, id);
  const { error } = await db().from('itinerary_items').delete().eq('id', id);
  fail(error);
  await loadTrip(tripId); // refreshes the trip's dates too
  queueExploreFacts(tripId);
}

// ---------- Hearts on places, hotels and lounges (hearts.sql) ----------

type HeartRow = {
  kind: HeartKind;
  key: string;
  name: string;
  category: Category | null;
  subtype: string | null;
  location: string | null;
  photo_url: string | null;
  created_at: string;
};

/** Loads what the signed-in person has hearted. Quietly empty until hearts.sql has been run. */
async function loadMyHearts(userId: string) {
  const { data, error } = await db()
    .from('hearts')
    .select('kind, key, name, category, subtype, location, photo_url, created_at')
    .eq('user_id', userId)
    .order('created_at');
  if (error) return;
  store.cacheHearts(
    userId,
    ((data ?? []) as HeartRow[]).map((r) => ({
      kind: r.kind,
      key: r.key,
      name: r.name,
      category: r.category ?? undefined,
      subtype: r.subtype ?? undefined,
      location: r.location ?? undefined,
      photoUrl: r.photo_url ?? undefined,
      createdAt: r.created_at,
    })),
  );
}

/** Hearts or unhearts a place or lounge. Optimistic: the heart fills at once, and goes back if saving fails. */
export async function toggleHeart(thing: Heartable) {
  const snapshot = storeSnapshot();
  const user = store.selectCurrentUser(snapshot);
  if (!user) throw new Error('Sign in first.');
  const on = !store.selectHearted(thing.kind, thing.key)(snapshot);
  const heart: Heart = {
    ...thing,
    name: thing.name.trim().slice(0, 160),
    location: thing.location?.trim().slice(0, 120) || undefined,
    // Only web photos travel; a photo picked from someone's phone stays with their trip.
    photoUrl: thing.photoUrl?.startsWith('https://') && thing.photoUrl.length <= 800 ? thing.photoUrl : undefined,
    createdAt: new Date().toISOString(),
  };
  store.setHeart(user.id, heart, on);
  if (!supabase) return;
  const { error } = on
    ? await db().from('hearts').upsert({
        user_id: user.id,
        kind: heart.kind,
        key: heart.key,
        name: heart.name,
        category: heart.category === 'stay' || heart.category === 'activity' ? heart.category : null,
        subtype: heart.subtype?.slice(0, 40) ?? null,
        location: heart.location ?? null,
        photo_url: heart.photoUrl ?? null,
        // Saves are never edited, and app users may not update the table: a plain upsert asks for
        // update rights and is refused, so an existing save is simply left as it is.
      }, { ignoreDuplicates: true })
    : await db().from('hearts').delete().eq('user_id', user.id).eq('kind', heart.kind).eq('key', heart.key);
  if (error) {
    store.setHeart(user.id, heart, !on);
    if (/relation|schema cache|does not exist/i.test(error.message)) {
      throw new Error('Hearts need a database update first: run hearts.sql in the Supabase SQL Editor.');
    }
    if (/hearts_kind_check|hearts_key_check/i.test(error.message)) {
      throw new Error(
        heart.kind === 'country'
          ? 'Saving countries needs a quick database update first: run country-saves.sql in Supabase.'
          : heart.kind === 'event'
          ? 'Saving events needs a quick database update first: run city-events.sql in Supabase.'
          : heart.kind === 'guide'
          ? 'Saving guides needs a quick database update first: run guide-saves.sql in Supabase.'
          : heart.kind === 'experience'
          ? 'Saving experiences needs a quick database update first: run experience-votes.sql in Supabase.'
          : 'Hearts on cities, lists and days need a database update first: run hearts-everywhere.sql.',
      );
    }
    throw new Error(error.message);
  }
}

// Cards ask for their own numbers; asks in the same moment go to the database as one call per kind.
const statsQueue = Object.fromEntries(HEART_KINDS.map((k) => [k, new Set<string>()])) as Record<HeartKind, Set<string>>;
const statsAsked = new Set<string>();
let statsTimer: ReturnType<typeof setTimeout> | null = null;

/** Asks for a place's or lounge's hearts, trips and ratings totals (once per page load, unless `fresh`). */
export function requestThingStats(kind: HeartKind, key: string, fresh = false) {
  if (!supabase || !key) return;
  const id = thingId(kind, key);
  if (statsAsked.has(id) && !fresh) return;
  statsAsked.add(id);
  statsQueue[kind].add(key);
  statsTimer ??= setTimeout(flushThingStats, 30);
}

async function flushThingStats() {
  statsTimer = null;
  for (const kind of HEART_KINDS) {
    const keys = [...statsQueue[kind]];
    if (!keys.length) continue;
    statsQueue[kind].clear();
    for (let i = 0; i < keys.length; i += 300) {
      const batch = keys.slice(i, i + 300);
      const { data, error } = await db().rpc('thing_stats', { p_kind: kind, p_keys: batch });
      if (error) continue; // hearts.sql not run yet: no numbers.
      const out: Record<string, ThingStats> = {};
      for (const r of (data ?? []) as { key: string; hearts: number; trips: number; rating: number | null; ratings: number; ups?: number; downs?: number }[]) {
        out[thingId(kind, r.key)] = { hearts: r.hearts, trips: r.trips, rating: r.rating ?? undefined, ratings: r.ratings, ups: r.ups ?? 0, downs: r.downs ?? 0 };
      }
      store.cacheThingStats(out);
    }
  }
}

// ---------- Popularity (hearts-everywhere.sql) ----------

export type PopularKind = HeartKind | 'trip';
export type PopularThing = { key: string; name: string; hearts: number; trips: number; ups: number; downs: number; copies: number; score: number };

/**
 * The most loved things of one kind, best first: hearts, trips, copies and votes rolled into one score
 * (weights in hearts-everywhere.sql). Empty until that SQL has been run, and in demo mode.
 */
export async function loadPopular(kind: PopularKind, limit = 20): Promise<PopularThing[]> {
  if (!supabase) return [];
  const { data, error } = await db().rpc('popular_things', { p_kind: kind, p_limit: limit });
  if (error) {
    if (/popular_things|schema cache|does not exist/i.test(error.message)) throw new Error('Run hearts-everywhere.sql to see what people love most.');
    throw new Error(error.message);
  }
  return ((data ?? []) as PopularThing[]).map((r) => ({ ...r, name: r.name ?? r.key }));
}

// ---------- Helpers ----------

function storeSnapshot() {
  return store.getState();
}

// ---------- Explore search index (explore_index.sql) ----------
//
// Explore searches the database a page at a time. Until explore_index.sql has been run and the index
// built (Admin → Explore index), and in demo mode, the same functions fall back to loading every
// public trip and working things out in the browser, as Explore always did.

type ExploreOptionsRow = { months: string[]; styles: string[]; lengths: string[]; budgets: number[]; stops: string[]; from_keys: string[]; place_keys: string[] };
export type ExploreOptions = { months: string[]; styles: string[]; lengths: string[]; budgets: number[]; stops: string[]; fromKeys: Set<string>; placeKeys: Set<string> };

let optionsLoad: Promise<ExploreOptions | null> | null = null;

/** What Explore's filters can offer, from the index. Null when the index isn't there or is empty. */
export function exploreOptions(): Promise<ExploreOptions | null> {
  if (!supabase) return Promise.resolve(null);
  optionsLoad ??= (async () => {
    const { data, error } = await db().rpc('explore_options');
    const row = (data as ExploreOptionsRow[] | null)?.[0];
    if (error || !row || !row.place_keys?.length) return null;
    return {
      months: row.months ?? [],
      styles: row.styles ?? [],
      lengths: row.lengths ?? [],
      budgets: row.budgets ?? [],
      stops: row.stops ?? [],
      fromKeys: new Set(row.from_keys ?? []),
      placeKeys: new Set(row.place_keys ?? []),
    };
  })().catch(() => null);
  return optionsLoad;
}

/** True when Explore can search the database; false means work from every public trip in the browser. */
export const exploreIndexReady = async () => !!(await exploreOptions());

export type TripSearch = {
  filters: Filters;
  sort?: 'popular' | 'newest' | 'copied' | 'saved';
  /** Instead of the filters' "from": trips leaving from any of these places (lower case), for Home. */
  fromNames?: string[];
  /** Only these people's trips. */
  owners?: string[];
  /** Leave out this person's trips. */
  excludeOwner?: string;
};
export type TripResults = { trips: Trip[]; facts: Map<string, TripFacts>; total: number };

/** Public trips matching Explore's filters, one page at a time, with each trip's facts. */
export async function searchPublicTrips(search: TripSearch, offset = 0, limit = 30): Promise<TripResults> {
  // The place list loads alongside the first request instead of before it.
  const geo = loadGeo();
  geo.catch(() => undefined); // still thrown where it's awaited below
  if (await exploreIndexReady()) {
    await geo;
    const p = searchParams(search.filters);
    const { data, error } = await db().rpc('search_trips', {
      ...p,
      p_from_names: search.fromNames?.length ? search.fromNames : null,
      p_owners: search.owners ?? null,
      p_exclude_owner: search.excludeOwner ?? null,
      p_sort: search.sort ?? 'popular',
      p_limit: limit,
      p_offset: offset,
    });
    fail(error);
    const rows = (data ?? []) as { trip_id: string; facts: TripFacts; total: number }[];
    const facts = new Map(rows.map((r) => [r.trip_id, r.facts]));
    const trips = await loadTripsById(rows.map((r) => r.trip_id));
    return { trips, facts, total: Number(rows[0]?.total ?? (offset ? offset : 0)) };
  }
  // In the browser, from every public trip.
  await loadPublicTrips();
  await geo;
  const state = store.getState();
  const all = store.selectPublicTrips(state);
  const facts = new Map(all.map((t) => [t.id, tripFacts(t, state.items.filter((i) => i.tripId === t.id))]));
  const q = compile(search.filters);
  const fromNames = search.fromNames?.length ? new Set(search.fromNames) : null;
  const whens = search.filters.when?.length ? search.filters.when : null;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let list = all.filter((t) => {
    const f = facts.get(t.id)!;
    if (whens) {
      const w = tripWhen(t.startDate, t.endDate, today);
      if (!w || !whens.includes(w)) return false;
    }
    if (search.owners && !search.owners.includes(t.ownerId)) return false;
    if (search.excludeOwner && t.ownerId === search.excludeOwner) return false;
    if (fromNames && ![f.from, f.fromCountry, f.fromContinent].some((v) => v && fromNames.has(norm(v)))) return false;
    return matches(f, q);
  });
  const sort = search.sort ?? 'popular';
  list = list.sort((a, b) =>
    sort === 'newest'
      ? b.createdAt.localeCompare(a.createdAt)
      : sort === 'copied'
        ? b.copies - a.copies
        : sort === 'saved'
          ? b.likes - a.likes
          : Number(!!b.featured) - Number(!!a.featured),
  );
  return { trips: list.slice(offset, offset + limit), facts, total: list.length };
}

// ---------- Friends' trips (friend-trips.sql) ----------

/** Travel → Friends sections: travelling today, coming up, back from, and no dates yet. */
export type FriendSection = 'now' | 'soon' | 'back' | 'undated';
export type FriendTripPage = { trips: Trip[]; friendsOf: Map<string, string[]>; facts: Map<string, TripFacts>; total: number; missing?: boolean };
export type FriendPlace = { place: string; friendIds: string[]; trips: number; nextStart: string | null; photo: string | null };

const friendSectionOf = (t: Trip, today: string): FriendSection => {
  if (!t.startDate) return 'undated';
  const end = t.endDate ?? t.startDate;
  return t.startDate > today ? 'soon' : end < today ? 'back' : 'now';
};

/**
 * Demo mode (and the rule the database follows, friend_trip_rows in friend-trips.sql): your travel friends' trips
 * that you're allowed to see. Public ones, and any trip you're on; never your own, archived trips or templates.
 * A friend counts if they own it or are going (not "Can't make it", not an unanswered invite).
 */
function localFriendTrips(today: string) {
  const state = storeSnapshot();
  const me = state.currentUserId;
  if (!me) return [];
  const friends = new Set(store.friendLists(store.selectFriendships(state), me).friends);
  const hideUpcoming = new Set(state.users.filter((u) => friends.has(u.id) && u.showUpcomingTrips === false).map((u) => u.id));
  const out: { trip: Trip; friendIds: string[]; place?: string }[] = [];
  for (const t of state.trips) {
    if (t.ownerId === me || t.archived || t.isTemplate) continue;
    const going = membersOf(t).filter((m) => m.rsvp !== 'no' && m.rsvp !== 'invited').map((m) => m.userId);
    let ids = [t.ownerId, ...going].filter((id) => friends.has(id));
    if (!ids.length) continue;
    const onIt = t.memberIds.includes(me);
    if (!onIt && t.visibility !== 'public') continue;
    if (!onIt && t.startDate && t.startDate > today) ids = ids.filter((id) => !hideUpcoming.has(id));
    if (!ids.length) continue;
    const place = t.destination?.trim() || tripFacts(t, state.items.filter((i) => i.tripId === t.id)).places[0];
    out.push({ trip: t, friendIds: [...new Set(ids)], place });
  }
  return out;
}

/** One section of Travel → Friends, a page at a time. `place` narrows to one place from friendPlaces. */
export async function loadFriendTrips(section: FriendSection, today: string, place: string | null, offset = 0, limit = 12): Promise<FriendTripPage> {
  if (!supabase) {
    await loadGeo();
    const all = localFriendTrips(today).filter((r) => friendSectionOf(r.trip, today) === section && (!place || r.place?.toLowerCase() === place.toLowerCase()));
    const end = (t: Trip) => t.endDate ?? t.startDate ?? '';
    all.sort((a, b) =>
      section === 'now' ? end(a.trip).localeCompare(end(b.trip))
        : section === 'soon' ? a.trip.startDate!.localeCompare(b.trip.startDate!)
          : section === 'back' ? end(b.trip).localeCompare(end(a.trip))
            : b.trip.createdAt.localeCompare(a.trip.createdAt),
    );
    const page = all.slice(offset, offset + limit);
    const state = storeSnapshot();
    return {
      trips: page.map((r) => r.trip),
      friendsOf: new Map(page.map((r) => [r.trip.id, r.friendIds])),
      facts: new Map(page.map((r) => [r.trip.id, tripFacts(r.trip, state.items.filter((i) => i.tripId === r.trip.id))])),
      total: all.length,
    };
  }
  const { data, error } = await db().rpc('friend_trips', { p_section: section, p_today: today, p_place: place, p_limit: limit, p_offset: offset });
  if (error) {
    // Before friend-trips.sql has run: an empty page that says so.
    if (/function|schema cache|does not exist/i.test(error.message)) return { trips: [], friendsOf: new Map(), facts: new Map(), total: 0, missing: true };
    fail(error);
  }
  const rows = (data ?? []) as { trip_id: string; friend_ids: string[]; facts: TripFacts | null; total: number }[];
  const trips = await loadTripsById(rows.map((r) => r.trip_id));
  // Friends who are going on someone else's trip: their profiles may not be loaded yet.
  const known = new Set(storeSnapshot().users.map((u) => u.id));
  const people = [...new Set(rows.flatMap((r) => r.friend_ids))].filter((id) => !known.has(id));
  if (people.length) store.cacheUsers((await fetchProfiles(people)).map((r) => toUser(r)));
  const facts = new Map<string, TripFacts>();
  for (const r of rows) if (r.facts) facts.set(r.trip_id, r.facts);
  // Private trips you're on have no public facts: work them out from their plans.
  const noFacts = trips.filter((t) => !facts.has(t.id)).map((t) => t.id);
  if (noFacts.length) {
    await Promise.all([loadItemsFor(noFacts).catch(() => undefined), loadGeo()]);
    const items = storeSnapshot().items;
    for (const t of trips) if (!facts.has(t.id)) facts.set(t.id, tripFacts(t, items.filter((i) => i.tripId === t.id)));
  }
  return { trips, friendsOf: new Map(rows.map((r) => [r.trip_id, r.friend_ids])), facts, total: Number(rows[0]?.total ?? 0) };
}

/** "Where your friends are going": places on friends' trips that are on now or coming up, most friends first. */
export async function friendPlaces(today: string, limit = 12): Promise<FriendPlace[]> {
  if (!supabase) {
    await loadGeo();
    const byPlace = new Map<string, FriendPlace>();
    for (const r of localFriendTrips(today)) {
      const s = friendSectionOf(r.trip, today);
      if (!r.place || (s !== 'now' && s !== 'soon')) continue;
      const k = r.place.toLowerCase();
      const p = byPlace.get(k) ?? { place: r.place, friendIds: [], trips: 0, nextStart: null, photo: null };
      p.friendIds = [...new Set([...p.friendIds, ...r.friendIds])];
      p.trips += 1;
      if (!p.nextStart || r.trip.startDate! < p.nextStart) [p.nextStart, p.photo] = [r.trip.startDate, r.trip.coverUrl ?? p.photo];
      byPlace.set(k, p);
    }
    return [...byPlace.values()]
      .sort((a, b) => b.friendIds.length - a.friendIds.length || (a.nextStart ?? '').localeCompare(b.nextStart ?? '') || a.place.localeCompare(b.place))
      .slice(0, limit);
  }
  const { data, error } = await db().rpc('friend_places', { p_today: today, p_limit: limit });
  if (error) {
    if (/function|schema cache|does not exist/i.test(error.message)) return [];
    fail(error);
  }
  return ((data ?? []) as { place: string; friend_ids: string[]; trips: number; next_start: string | null; photo: string | null }[]).map((r) => ({
    place: r.place,
    friendIds: r.friend_ids ?? [],
    trips: Number(r.trips),
    nextStart: r.next_start,
    photo: r.photo,
  }));
}

/** Trips by id, in that order, from the cache or the database. */
export async function loadTripsById(ids: string[]): Promise<Trip[]> {
  const have = new Map(store.getState().trips.map((t) => [t.id, t]));
  const missing = ids.filter((id) => !have.has(id));
  if (missing.length) {
    const { data, error } = await db().from('trips').select(TRIP_SELECT).in('id', missing);
    fail(error);
    cacheTripRows((data ?? []) as TripRow[]);
  }
  const now = new Map(store.getState().trips.map((t) => [t.id, t]));
  return ids.map((id) => now.get(id)).filter((t): t is Trip => !!t);
}

export type CitySearch = {
  query?: string;
  continent?: string[];
  country?: string[];
  style?: string[];
  stay?: string[];
  month?: string[];
  keys?: string[];
  minThings?: number;
  sort?: 'popular' | 'things' | 'az';
};
export type CityHit = CitySummary & { hits: string[] };
export type CityResults = { cities: CityHit[]; total: number };

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

type CityRow = {
  city_key: string; name: string; country: string | null; continent: string | null; photo_url: string | null; trips: number; things: number;
  styles: string[]; month_counts: number[]; nights: number[]; hits: string[]; total: number;
};

/** Explore → Cities: cities matching a search and filters, one page at a time. */
export async function findCities(search: CitySearch, offset = 0, limit = 30): Promise<CityResults> {
  if (await exploreIndexReady()) {
    const list = <T,>(v?: T[]) => (v?.length ? v : null);
    const words = search.query?.trim() ? norm(search.query).split(/\s+/).filter(Boolean) : null;
    const { data, error } = await db().rpc('list_cities', {
      p_words: words,
      p_continents: list(search.continent),
      p_countries: list(search.country),
      p_styles: list(search.style),
      p_stays: list(search.stay),
      p_months: list(search.month?.map((m) => MONTH_NAMES.indexOf(m))),
      p_keys: list(search.keys),
      p_min_things: search.minThings ?? 0,
      p_sort: search.sort ?? 'popular',
      p_limit: limit,
      p_offset: offset,
    });
    fail(error);
    const rows = (data ?? []) as CityRow[];
    const order = CITY_STYLES as readonly string[];
    return {
      // Already in this order once search-ranking.sql is run; until then this fixes up each page.
      cities: rankCityHits(search, rows.map((r) => ({
        key: r.city_key,
        name: r.name,
        country: r.country ?? undefined,
        continent: r.continent ?? undefined,
        photoUrl: r.photo_url ?? undefined,
        tripCount: Number(r.trips),
        thingCount: Number(r.things),
        styles: [...r.styles].sort((a, b) => order.indexOf(a) - order.indexOf(b)),
        monthCounts: r.month_counts,
        nights: r.nights,
        hits: r.hits,
      }))),
      total: Number(rows[0]?.total ?? 0),
    };
  }
  await loadPublicTrips();
  const all = localCities();
  const found = filterCities(all, {
    query: search.query ?? '',
    continent: search.continent ?? [],
    country: search.country ?? [],
    style: (search.style ?? []) as CityFilters['style'],
    stay: (search.stay ?? []) as CityFilters['stay'],
    month: search.month ?? [],
  })
    .filter(({ city }) => (!search.keys || search.keys.includes(city.key)) && city.places.length + city.dayTrips.length >= (search.minThings ?? 0))
    .map(({ city, hits }) => ({ ...summarize(city), hits: hits.slice(0, 3).map((h) => h.title) }));
  const sort = search.sort ?? 'popular';
  found.sort((a, b) =>
    sort === 'az' ? a.name.localeCompare(b.name) : sort === 'things' ? b.thingCount - a.thingCount : b.tripCount - a.tripCount || b.thingCount - a.thingCount,
  );
  return { cities: rankCityHits(search, found).slice(offset, offset + limit), total: found.length };
}

/**
 * With a search, cities found by their own name come before cities found through one of their places, and
 * with the usual sort the closest names come first: the whole name, then names starting with it, a word
 * starting with it, then anywhere in the name ("lima": Lima, then Limassol, then Mexico City for its
 * Licorería Limantour). The same order as list_cities() in search-ranking.sql. Stable, so ties keep their order.
 */
function rankCityHits(search: CitySearch, cities: CityHit[]): CityHit[] {
  const q = search.query?.trim();
  if (!q) return cities;
  const popular = (search.sort ?? 'popular') === 'popular';
  const tier = (c: CityHit) => {
    if (c.hits.length) return 9; // found through its places
    if (!popular) return 0;
    const t = nameTier(c.name, q);
    // "Lima Peru": the name and country together start with the search.
    if (t > 1 && foldText(`${c.name} ${c.country ?? ''}`).startsWith(foldText(q))) return 1;
    return t;
  };
  return cities
    .map((c, i) => ({ c, i, t: tier(c) }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map((x) => x.c);
}

/** Every city, from the public trips in the browser (the fallback, and demo mode). */
export function localCities(): City[] {
  const state = store.getState();
  const trips = store.selectPublicTrips(state);
  const ids = new Set(trips.map((t) => t.id));
  return buildCities(trips, state.items.filter((i) => ids.has(i.tripId)));
}

/**
 * Loads the public trips (and their plans) that stay or do things in one city, by its key or link
 * slug, so the city's pages can be worked out from them. Returns their ids.
 */
export async function loadCityTrips(city: string): Promise<string[]> {
  if (!(await exploreIndexReady())) {
    await loadPublicTrips();
    return store.selectPublicTrips(store.getState()).map((t) => t.id);
  }
  const { data, error } = await db().rpc('city_trip_ids', { p_city: city, p_limit: 300 });
  fail(error);
  const ids = [...new Set(((data ?? []) as { trip_id: string }[]).map((r) => r.trip_id))];
  await loadTripsById(ids);
  const state = store.getState();
  const haveItems = new Set(state.items.map((i) => i.tripId));
  await loadItemsFor(ids.filter((id) => !haveItems.has(id)));
  return ids;
}

export type FamousPlace = {
  cityKey: string;
  slug: string;
  name: string;
  subtype: string;
  location: string;
  photoUrl?: string;
  description?: string;
  fame: number;
};

/**
 * Well-known places in a town from the free catalog (Wikidata imports), best known first. City pages add
 * the ones travellers haven't put in a trip yet. Quietly empty until catalog-import.sql has been run.
 */
export async function loadFamousPlaces(city: string, limit = 60): Promise<FamousPlace[]> {
  if (!supabase || !city) return [];
  try {
    const { data, error } = await db().rpc('city_catalog_places', { p_city: city, p_limit: limit });
    if (error) return [];
    type Row = { city_key: string; slug: string; name: string; subtype: string | null; location: string | null; photo_url: string | null; description: string | null; fame: number | null };
    return ((data ?? []) as Row[]).map((r) => ({
      cityKey: r.city_key,
      slug: r.slug,
      name: r.name,
      subtype: r.subtype ?? 'other',
      location: r.location ?? r.city_key,
      photoUrl: r.photo_url ?? undefined,
      description: r.description ?? undefined,
      fame: r.fame ?? 0,
    }));
  } catch {
    return [];
  }
}

/** A stay from the places catalog, as Hotels → Browse lists it. */
export type CatalogStay = { cityKey: string; slug: string; name: string; subtype: string; location: string; photoUrl?: string; stars?: number; fame: number; /** Saves, trips and votes together (content_signal_totals). */ score: number };

/** Most catalog stays Hotels → Browse loads at once. Past this the page needs server-side filters. */
export const BROWSE_STAYS_MAX = 20_000;

/**
 * Every stay in the places catalog, most popular with travellers first, a thousand at a time (Supabase sends at
 * most that many rows per call), three calls side by side. Uses browse_stays (hotel-class-popular.sql); until that has been run, reads the places
 * table directly with the same columns, so the page works either way.
 */
export async function loadCatalogStays(onPage?: (sofar: CatalogStay[]) => void): Promise<CatalogStay[]> {
  if (!supabase) return [];
  const out: CatalogStay[] = [];
  const PAGE = 1000;
  /** Pages asked for at once: a few calls side by side take about as long as one, not one after another. */
  const WAVE = 3;
  type Row = { city_key: string; slug: string; name: string; subtype: string | null; location: string | null; photo_url: string | null; stars?: number | null; fame: number | null; score?: number | null; info?: { osm?: { stars?: number } } | null };
  const add = (rows: Row[]) => {
    for (const r of rows) {
      const stars = Number(r.stars);
      out.push({
        cityKey: r.city_key,
        slug: r.slug,
        name: r.name,
        subtype: r.subtype ?? 'hotel',
        location: r.location ?? r.city_key,
        photoUrl: r.photo_url ?? undefined,
        stars: stars >= 1 && stars <= 5 ? stars : undefined,
        fame: r.fame ?? 0,
        score: r.score ?? 0,
      });
    }
    onPage?.([...out]);
  };
  // browse_stays, a few pages at a time, kept in order.
  let rpc = true;
  for (let from = 0; from < BROWSE_STAYS_MAX; from += PAGE * WAVE) {
    const offsets = Array.from({ length: WAVE }, (_, i) => from + i * PAGE).filter((o) => o < BROWSE_STAYS_MAX);
    // All asked at once; each is added as soon as it and the ones before it are in, so the first page shows early.
    const pages = offsets.map((o) => db().rpc('browse_stays', { p_offset: o, p_limit: PAGE }));
    let done = false;
    for (const [i, page] of pages.entries()) {
      const { data, error } = await page;
      if (error) {
        if (from === 0 && i === 0) rpc = false;
        done = true;
        break;
      }
      const rows = (data ?? []) as Row[];
      if (rows.length) add(rows);
      if (rows.length < PAGE) {
        done = true;
        break;
      }
    }
    if (done) break;
  }
  if (rpc) return out;
  // Before hotel-class-popular.sql has been run: the places table directly, with the same columns.
  for (let from = 0; from < BROWSE_STAYS_MAX; from += PAGE) {
    const { data, error } = await db()
      .from('places')
      .select('city_key, slug, name, subtype, location, photo_url, fame, info->osm')
      .eq('category', 'stay')
      .order('fame', { ascending: false, nullsFirst: false })
      .order('name')
      .order('city_key')
      .range(from, from + PAGE - 1);
    if (error) break;
    const rows = ((data ?? []) as unknown as (Row & { osm?: { stars?: number } | null })[]).map((r) => ({ ...r, stars: r.osm?.stars ?? null }));
    add(rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

/** A well-known place near a drive: how far along it is (0 to 1) and how far off the road (km). */
export type RoutePlace = FamousPlace & { lat: number; lng: number; along: number; offKm: number };

/**
 * Catalog sights within `km` of a drive, best known first, from points along the road (roads.ts roadLine).
 * Quietly empty until places-along-route.sql has been run.
 */
export async function loadPlacesAlongRoute(points: [number, number][], km = 12, limit = 60): Promise<RoutePlace[]> {
  if (!supabase || points.length < 2) return [];
  try {
    const { data, error } = await db().rpc('places_along_route', { p_points: points, p_km: km, p_limit: limit });
    if (error) return [];
    type Row = {
      city_key: string; slug: string; name: string; subtype: string | null; location: string | null; photo_url: string | null;
      description: string | null; fame: number | null; lat: number; lng: number; along: number; off_km: number;
    };
    return ((data ?? []) as Row[]).map((r) => ({
      cityKey: r.city_key,
      slug: r.slug,
      name: r.name,
      subtype: r.subtype ?? 'other',
      location: r.location ?? r.city_key,
      photoUrl: r.photo_url ?? undefined,
      description: r.description ?? undefined,
      fame: r.fame ?? 0,
      lat: r.lat,
      lng: r.lng,
      along: r.along,
      offKm: r.off_km,
    }));
  } catch {
    return [];
  }
}

// Which cities have a page, asked for in batches so many trip cards cost one request.
const knownCities = new Map<string, boolean>();
type AskQueue = { keys: Set<string>; waiters: (() => void)[] };
let askQueue: AskQueue | null = null;

/** Whether Explore has a page for each of these city keys. */
export async function citiesWithPages(keys: string[]): Promise<Set<string>> {
  const want = [...new Set(keys.filter(Boolean))];
  const unknown = want.filter((k) => !knownCities.has(k));
  if (unknown.length) {
    if (!(await exploreIndexReady())) {
      await loadPublicTrips();
      const all = new Set(localCities().map((c) => c.key));
      for (const k of unknown) knownCities.set(k, all.has(k));
    } else {
      await new Promise<void>((resolve) => {
        if (!askQueue) {
          const queue: AskQueue = { keys: new Set<string>(), waiters: [] };
          askQueue = queue;
          setTimeout(async () => {
            askQueue = null;
            const ask = [...queue.keys];
            try {
              const { cities } = await findCities({ keys: ask }, 0, ask.length);
              const found = new Set(cities.map((c) => c.key));
              for (const k of ask) knownCities.set(k, found.has(k));
            } catch {
              // Leave them unknown: no city links this time.
            }
            for (const w of queue.waiters) w();
          }, 50);
        }
        const queue = askQueue as AskQueue;
        unknown.forEach((k) => queue.keys.add(k));
        queue.waiters.push(resolve);
      });
    }
  }
  return new Set(want.filter((k) => knownCities.get(k)));
}

// Keeping a trip's index rows up to date. Planners' browsers do it a moment after each change.
const factsTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function queueExploreFacts(tripId: string) {
  if (!supabase) return;
  clearTimeout(factsTimers.get(tripId));
  factsTimers.set(
    tripId,
    setTimeout(() => {
      factsTimers.delete(tripId);
      void saveExploreFacts(tripId).catch(() => undefined);
    }, 1500),
  );
}

async function saveExploreFacts(tripId: string) {
  await loadGeo();
  const state = store.getState();
  const trip = state.trips.find((t) => t.id === tripId);
  if (!trip) return;
  const rows = exploreRows(trip, state.items.filter((i) => i.tripId === tripId));
  const { error } = await db().rpc('save_explore_facts', { p_trip: tripId, p_version: FACTS_VERSION, p_facts: rows.facts, p_cities: rows.cities });
  // Before explore_index.sql has been run there's nothing to save to.
  if (error && !/function|schema cache|does not exist/i.test(error.message)) throw new Error(error.message);
}

export type ExploreIndexStatus = { trips: number; indexed: number; stale: number; outdated: number };

/** Admins: how much of the index is missing or out of date. Null before explore_index.sql has been run. */
export async function exploreIndexStatus(): Promise<ExploreIndexStatus | null> {
  const { data, error } = await db().rpc('explore_index_status', { p_version: FACTS_VERSION });
  if (error) {
    if (/function|schema cache|does not exist/i.test(error.message)) return null;
    throw new Error(error.message);
  }
  const r = (data as Record<string, number>[])[0];
  return { trips: Number(r.trips), indexed: Number(r.indexed), stale: Number(r.stale), outdated: Number(r.outdated) };
}

/**
 * Admins: (re)builds the index for every trip that's missing, changed or built by older code. The server does
 * the work (api/explore-index.ts, explore-index-job.sql), about 20 seconds a call; this keeps calling it until
 * nothing is left. Calls onProgress with the trips done so far; stops early when shouldStop() says so.
 */
export async function rebuildExploreIndex(onProgress: (done: number) => void, shouldStop: () => boolean) {
  let done = 0;
  let idle = 0;
  let timeouts = 0;
  while (!shouldStop()) {
    const session = await liveSession();
    const res = await fetch('/api/explore-index', { method: 'POST', headers: session ? { authorization: `Bearer ${session.access_token}` } : {} });
    // A call that runs past Vercel's limit (504) keeps every batch it saved, so just go again (a few times).
    if ((res.status === 504 || res.status === 502) && timeouts < 3) {
      timeouts++;
      continue;
    }
    timeouts = 0;
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      indexed?: number;
      left?: { queued: number; stale: number; outdated: number; failed?: number; lastError?: string | null } | null;
    };
    if (!res.ok) throw new Error(body.error ?? `The index job didn’t run (${res.status}). Try again.`);
    done += body.indexed ?? 0;
    onProgress(done);
    const left = body.left ? body.left.queued + body.left.stale + body.left.outdated : 0;
    if (!body.left) throw new Error('The index job ran but couldn’t read what’s left to build. Try again.');
    if (!left) {
      // Trips that failed stay queued and are tried again later; say why so it doesn't look like it just stopped.
      if (body.left?.failed) {
        throw new Error(`${body.left.failed} trips couldn’t be built yet (tried again automatically). Last error: ${body.left.lastError ?? 'unknown'}`);
      }
      break;
    }
    // Nothing moved twice in a row: the rest can't be built (the job skips those), so stop asking.
    idle = body.indexed ? 0 : idle + 1;
    if (idle >= 2) break;
  }
  optionsLoad = null; // the filters may offer more now
  return done;
}

/** Continents and countries that have city pages, for Explore → Cities' filters. */
export async function cityOptions(): Promise<{ continent: string; country: string }[]> {
  if (await exploreIndexReady()) {
    const { data, error } = await db().rpc('city_options');
    fail(error);
    return (data ?? []) as { continent: string; country: string }[];
  }
  await loadPublicTrips();
  return localCities()
    .filter((c) => c.country)
    .map((c) => ({ continent: c.continent ?? '', country: c.country! }));
}

/** Explore → Trips' filter choices and the places trips leave from and go to (to rank search suggestions). */
export async function exploreFilterOptions(): Promise<ExploreOptions> {
  const ready = await exploreOptions();
  if (ready) return ready;
  await Promise.all([loadPublicTrips(), loadGeo()]);
  const state = store.getState();
  const all = store.selectPublicTrips(state).map((t) => tripFacts(t, state.items.filter((i) => i.tripId === t.id)));
  const uniq = <T,>(v: (T | undefined)[]) => [...new Set(v.filter((x): x is T => x !== undefined))];
  return {
    months: uniq(all.map((f) => f.month)),
    styles: uniq(all.flatMap((f) => f.styles)),
    lengths: uniq(all.map((f) => f.length)),
    budgets: uniq(all.map((f) => f.budget)),
    stops: uniq(all.map((f) => f.stops)),
    fromKeys: new Set(all.flatMap((f) => f.fromKeys)),
    placeKeys: new Set(all.flatMap((f) => f.placeKeys)),
  };
}

/**
 * The public trips Home picks its rows from: popular ones, ones by people you follow, ones leaving from
 * near you, ones to your dream places and ones in your travel styles. Home ranks them itself.
 */
export async function loadHomePool(
  user: User,
  followingIds: string[],
  home: { places: Set<string>; country?: string } | null,
  dreamWords: string[],
  styles: string[],
): Promise<{ trips: Trip[]; facts: Map<string, TripFacts> }> {
  if (!(await exploreIndexReady())) {
    await Promise.all([loadPublicTrips(), loadGeo()]);
    const state = store.getState();
    const trips = store.selectPublicTrips(state);
    return { trips, facts: new Map(trips.map((t) => [t.id, tripFacts(t, state.items.filter((i) => i.tripId === t.id))])) };
  }
  const E = EMPTY_FILTERS;
  const asks: [TripSearch, number][] = [[{ filters: E, excludeOwner: user.id }, 100]];
  if (followingIds.length) asks.push([{ filters: E, owners: followingIds, sort: 'newest' }, 60]);
  if (home) {
    asks.push([{ filters: E, fromNames: [...home.places].map(norm), excludeOwner: user.id }, 40]);
    if (home.country) asks.push([{ filters: E, fromNames: [norm(home.country)], excludeOwner: user.id }, 40]);
  }
  for (const w of [...new Set(dreamWords)].slice(0, 12)) asks.push([{ filters: { ...E, to: w }, excludeOwner: user.id }, 20]);
  if (styles.length) asks.push([{ filters: { ...E, style: styles as Filters['style'] }, excludeOwner: user.id }, 60]);
  const results = await Promise.all(asks.map(([s, n]) => searchPublicTrips(s, 0, n).catch(() => null)));
  const facts = new Map<string, TripFacts>();
  const trips = new Map<string, Trip>();
  for (const r of results) {
    if (!r) continue;
    r.facts.forEach((f, id) => facts.set(id, f));
    r.trips.forEach((t) => trips.set(t.id, t));
  }
  return { trips: [...trips.values()], facts };
}

export type PlaceListing = { key: string; title: string; location: string; category: Category; subtype: string; photoUrl?: string };

/** Admins: every hotel, sight and restaurant Explore knows, for filling in photos. */
export async function loadAllPlaces(): Promise<PlaceListing[]> {
  if (await exploreIndexReady()) {
    type Row = { city_key: string; slug: string; name: string; category: Category | null; subtype: string | null; location: string | null };
    const out: PlaceListing[] = [];
    for (let from = 0; from < 100000; from += 1000) {
      const { data, error } = await db()
        .from('places')
        .select('city_key, slug, name, category, subtype, location')
        .order('city_key')
        .order('slug')
        .range(from, from + 999);
      fail(error);
      for (const r of (data ?? []) as Row[]) {
        out.push({ key: `${r.city_key}/${r.slug}`, title: r.name, location: r.location ?? r.city_key, category: r.category ?? 'activity', subtype: r.subtype ?? 'other' });
      }
      if ((data ?? []).length < 1000) break;
    }
    return out;
  }
  await loadPublicTrips();
  const out = new Map<string, PlaceListing>();
  for (const c of localCities()) {
    for (const p of [...c.places, ...c.dayTrips, ...c.stays]) {
      const key = placeKeyOf(p.title, p.location);
      if (!out.has(key)) out.set(key, { key, title: p.title, location: p.location, category: p.category, subtype: p.subtype, photoUrl: p.photoUrl });
    }
  }
  return [...out.values()];
}

// ---------- What things to do cost (thing_costs.sql) ----------

/**
 * Cost bands (0 free, 1 $, 2 $$, 3 $$$ per person) by place key, from what travellers paid. Only the band
 * leaves the database. Empty in demo mode and before thing_costs.sql has been run.
 */
export async function loadThingCosts(keys: string[]): Promise<Record<string, { band: number; prices: number }>> {
  const out: Record<string, { band: number; prices: number }> = {};
  if (!isSupabaseConfigured || !keys.length) return out;
  for (let i = 0; i < keys.length; i += 300) {
    const { data, error } = await db().rpc('thing_costs', { p_keys: keys.slice(i, i + 300) });
    if (error) return out;
    for (const r of (data ?? []) as { key: string; band: number; prices: number }[]) out[r.key] = { band: r.band, prices: r.prices };
  }
  return out;
}

// ---------- Votes on neighbourhoods (content-votes.sql) ----------

/** What can be voted on besides places and lounges. Key as in hearts: "<city key>|<area slug>" or the city key. */
export type VoteKind = 'area' | 'city' | 'experience' | 'day' | 'country' | 'card' | 'program';
export type ContentVote = { userId: string; vote?: 1 | -1; note?: string; createdAt: string };
type ContentVoteRow = { kind: string; key: string; user_id: string; vote: number | null; note: string | null; created_at: string };
const NEEDS_CONTENT_VOTES = 'Votes on neighbourhoods need a quick database update first: run content-votes.sql in Supabase.';

/** Everyone's votes and comments on a neighbourhood, newest first, with their authors loaded. */
export async function loadContentVotes(kind: VoteKind, key: string): Promise<ContentVote[]> {
  if (!supabase) return [];
  const { data, error } = await db().from('content_votes').select('*').eq('kind', kind).eq('key', key).order('updated_at', { ascending: false }).limit(200);
  if (error) return [];
  const list = ((data ?? []) as ContentVoteRow[]).map((r) => ({
    userId: r.user_id,
    vote: r.vote === 1 || r.vote === -1 ? (r.vote as 1 | -1) : undefined,
    note: r.note ?? undefined,
    createdAt: r.created_at,
  }));
  const authors = [...new Set(list.map((r) => r.userId))];
  if (authors.length) store.cacheUsers((await fetchProfiles(authors)).map((p) => toUser(p)));
  await checkHeldVoters(authors);
  return list;
}

/** Your up or down vote (or none) and comment (or none) on a neighbourhood. Replaces your earlier row. */
export async function voteContent(kind: VoteKind, key: string, vote: 1 | -1 | null, note: string): Promise<ContentVote> {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  const now = new Date().toISOString();
  const comment = cleanComment(note);
  let createdAt = now;
  if (supabase) {
    const { data, error } = await db()
      .from('content_votes')
      .upsert({ kind, key, user_id: user.id, vote, note: comment, updated_at: now })
      .select('*')
      .single<ContentVoteRow>();
    if (error && /relation|schema cache|does not exist/i.test(error.message)) throw new Error(NEEDS_CONTENT_VOTES);
    if (error && /content_votes_kind_check/i.test(error.message) && (kind === 'card' || kind === 'program')) throw new Error('Votes on cards and programs need a quick database update first: run rewards-stats.sql in Supabase.');
    if (error && /content_votes_kind_check/i.test(error.message)) throw new Error(kind === 'country' ? 'Votes on countries need a quick database update first: run country-saves.sql in Supabase.' : `Votes on ${kind === 'experience' ? 'experiences' : 'cities'} need a quick database update first: run ${kind === 'experience' ? 'experience-votes.sql' : 'city-votes.sql'} in Supabase.`);
    fail(error);
    if (data) createdAt = data.created_at;
  }
  if (kind !== 'card' && kind !== 'program') requestThingStats(kind, key, true);
  return { userId: user.id, vote: vote ?? undefined, note: comment ?? undefined, createdAt };
}

/** Takes back your vote and comment on a neighbourhood. */
export async function deleteContentVote(kind: VoteKind, key: string) {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) throw new Error('Sign in first.');
  if (supabase) fail((await db().from('content_votes').delete().eq('kind', kind).eq('key', key).eq('user_id', user.id)).error);
  if (kind !== 'card' && kind !== 'program') requestThingStats(kind, key, true);
}

/**
 * How many travellers have a card or program in their wallet (rewards-stats.sql): one rewards program by
 * id, or any of some cards (one card, or every card that earns a bank currency). Null until the SQL is run.
 */
export async function walletHolders(q: { cards?: string[]; program?: string }): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('wallet_holders', { p_cards: q.cards ?? [], p_program: q.program ?? null });
  return error || typeof data !== 'number' ? null : data;
}

export type RewardsStat = { holders: number; ups: number; downs: number };

/** Wallet counts and votes for a list of cards or programs at once (rewards-stats.sql). Empty until it's run. */
export async function loadRewardsStats(kind: 'card' | 'program', ids: string[]): Promise<Map<string, RewardsStat>> {
  const out = new Map<string, RewardsStat>();
  if (!supabase || !ids.length) return out;
  const { data, error } = await supabase.rpc('rewards_stats', { p_kind: kind, p_ids: ids });
  if (error || !Array.isArray(data)) return out;
  for (const r of data as { id: string; holders: number; ups: number; downs: number }[]) out.set(r.id, { holders: r.holders, ups: r.ups, downs: r.downs });
  return out;
}

/** Public trips by id, in that order (cached or fetched). */
export const tripsByIds = (ids: string[]): Promise<Trip[]> => loadTripsById(ids);


/**
 * Flight items in public trips that look like they're on this airline: the flight number starts with
 * its code, or the airline's name starts with its first word. Callers check each one properly.
 */
export async function publicFlightsOn(code: string, name: string): Promise<ItineraryItem[]> {
  if (!isSupabaseConfigured) return [];
  const first = name.split(/\s+/)[0] ?? code;
  // An indexed lookup in the database (scale-rollups.sql): a text search through the plans table checks every row.
  const { data, error } = await db().rpc('public_flights_on', { p_code: code, p_first_word: first, p_limit: 1000 });
  fail(error);
  return ((data ?? []) as ItemRow[]).map(toItem);
}

/** Stay items in public trips whose name has one of these words. Callers check each one properly. */
export async function publicStaysNamed(words: string[]): Promise<ItineraryItem[]> {
  if (!isSupabaseConfigured || !words.length) return [];
  const { data, error } = await db().rpc('public_stays_named', { p_words: words, p_limit: 1000 });
  fail(error);
  return ((data ?? []) as ItemRow[]).map(toItem);
}

// ---------- Your votes (My travel → Your votes; account-trust.sql) ----------

/** Something you voted up or down: a place, lounge, city, neighbourhood or experience. */
export type MyVote = {
  kind: 'place' | 'lounge' | 'city' | 'area' | 'experience';
  /** As in hearts: place "<city key>/<slug>", lounge id, city key, area or experience "<city key>|<slug>". */
  key: string;
  vote: 1 | -1;
  hasComment: boolean;
  votedAt: string;
  /** From the places table or anyone's save of it; filled from the key when we have neither. */
  name?: string;
  category?: Category;
  subtype?: string;
  location?: string;
  photoUrl?: string;
  /** Whether your votes count toward public scores yet. */
  counted: boolean;
};
type MyVoteRow = {
  kind: string; key: string; vote: number; has_comment: boolean; voted_at: string;
  name: string | null; category: string | null; subtype: string | null; location: string | null; photo_url: string | null; counted: boolean;
};

/** Everything you've voted on, newest first. Empty until account-trust.sql has been run. */
export async function loadMyVotes(): Promise<MyVote[]> {
  const user = store.selectCurrentUser(storeSnapshot());
  if (!user) return [];
  if (!supabase) {
    // Demo mode: the place and lounge votes kept in this browser.
    const s = storeSnapshot();
    const out: MyVote[] = [];
    for (const list of Object.values(s.placeReviews ?? {})) {
      for (const r of list) {
        const v = r.userId === user.id ? voteOf({ vote: r.vote, rating: r.rating || null }) : undefined;
        if (v) out.push({ kind: 'place', key: r.placeKey, vote: v, hasComment: !!r.note, votedAt: r.createdAt, counted: true });
      }
    }
    for (const list of Object.values(s.loungeReviews ?? {})) {
      for (const r of list) {
        const v = r.userId === user.id ? voteOf({ vote: r.vote, rating: r.rating || null }) : undefined;
        if (v) out.push({ kind: 'lounge', key: r.loungeId, vote: v, hasComment: !!r.note, votedAt: r.createdAt, counted: true });
      }
    }
    return out.sort((a, b) => b.votedAt.localeCompare(a.votedAt));
  }
  const { data, error } = await db().rpc('my_votes');
  if (error) return [];
  return ((data ?? []) as MyVoteRow[])
    .filter((r) => r.vote === 1 || r.vote === -1)
    .map((r) => ({
      kind: r.kind as MyVote['kind'],
      key: r.key,
      vote: r.vote as 1 | -1,
      hasComment: r.has_comment,
      votedAt: r.voted_at,
      name: r.name ?? undefined,
      category: (r.category as Category | null) ?? undefined,
      subtype: r.subtype ?? undefined,
      location: r.location ?? undefined,
      photoUrl: r.photo_url ?? undefined,
      counted: r.counted,
    }));
}

/**
 * Friends-and-sharing badge numbers that need other people's rows (social_badge_counts, social-badges SQL):
 * travel friends, saves of your lists and sample days, home-city votes, date grids, shown journal notes.
 * Null before that SQL has run or with no database, so those badges just show no progress.
 */
export async function loadSocialCounts(userId: string): Promise<SocialCounts | null> {
  if (!supabase || !userId) return null;
  const { data, error } = await db().rpc('social_badge_counts', { p_user: userId });
  if (error || !data) return null;
  const d = data as Record<string, number>;
  const num = (k: string) => Number(d[k] ?? 0) || 0;
  return {
    crew: num('crew'),
    saves: num('saves'),
    homeVotes: num('homeVotes'),
    grids: num('grids'),
    stories: num('stories'),
    votesCast: num('votesCast'),
    chat: num('chat'),
    saved: num('saved'),
    files: num('files'),
    imports: num('imports'),
    todos: num('todos'),
    photos: num('photos'),
  };
}

// ---------- Landmark families (place-parts migration) ----------

export type PlaceFamilyRow = { role: 'parent' | 'part'; city_key: string; slug: string; name: string; subtype: string | null; photo_url: string | null };

/** The landmark a place belongs to, and the ways to visit that belong to it. Empty before the SQL runs. */
export async function loadPlaceFamily(placeKey: string): Promise<PlaceFamilyRow[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await db().rpc('place_family', { p_key: placeKey });
  return error ? [] : ((data ?? []) as PlaceFamilyRow[]);
}
