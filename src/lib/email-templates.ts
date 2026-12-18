/**
 * Every email the app sends, in one place: the default words (used until an admin edits them in Admin → Emails),
 * the {{variables}} each one gets, which "what you hear from us" category it belongs to, and the one branded layout
 * they all share. Pure TypeScript with no app imports, so both the server (api/_email.ts) and the admin editor's
 * preview use exactly the same rendering.
 *
 * Body format (kept simple so it's safe to edit in a text box):
 *   # Big title                        a heading line
 *   A blank line                       starts a new paragraph
 *   [Button label]({{link}})           on its own line: a button
 *   - item                             a bullet list
 *   **bold**                           bold text
 *   {{fares}}                          a block variable on its own line (cards in HTML, lines in plain text)
 */

// ── What people can choose to hear (Settings → Notifications) ──────────────────────────────────────────

export type CommChannel = 'email' | 'push' | 'bell';
export type CommCategory = 'trips' | 'friends' | 'messages' | 'flight_day' | 'fare_deals' | 'points' | 'price_drops' | 'travel_docs' | 'news';
export type CommPrefs = Partial<Record<CommCategory, Partial<Record<CommChannel, boolean>>>>;

export const COMM_CATEGORIES: { id: CommCategory; label: string; text: string; channels: CommChannel[] }[] = [
  { id: 'trips', label: 'Trip activity', text: 'Trip invites, replies to you in trip chat, to-dos given to you, Trip check alerts and booking emails you forward once they’re read.', channels: ['email', 'push', 'bell'] },
  { id: 'friends', label: 'Travel friends', text: 'Friend requests, and friends who share their flights with you.', channels: ['email', 'push', 'bell'] },
  { id: 'messages', label: 'Messages', text: 'New messages from travel friends. Email only if you haven’t read them after 15 minutes. Mute one chat from its ⋯ menu.', channels: ['email', 'push', 'bell'] },
  { id: 'flight_day', label: 'Flight day', text: 'Check-in reminders, time to leave, gate changes, delays and landings. Pick which ones on Your alerts.', channels: ['email', 'push', 'bell'] },
  { id: 'fare_deals', label: 'Fare deals', text: 'Matches for your fare and points alerts. Set up the alerts themselves on Your alerts.', channels: ['email', 'push', 'bell'] },
  { id: 'points', label: 'Points and miles', text: 'Transfer bonuses, better card offers and points about to expire (Jetsetter).', channels: ['email', 'push', 'bell'] },
  { id: 'price_drops', label: 'Price drops', text: 'When a flight or stay you booked gets cheaper.', channels: ['email', 'push', 'bell'] },
  { id: 'travel_docs', label: 'Visa and passport reminders', text: 'Entry rules and passport dates for your upcoming trips.', channels: ['email', 'push', 'bell'] },
  { id: 'news', label: 'News and tips', text: 'New features and the odd travel tip. Never more than a couple a month.', channels: ['email', 'bell'] },
];

/** Everything is on, except news and tips by email, which people opt in to. */
export function commWants(prefs: CommPrefs | null | undefined, category: CommCategory, channel: CommChannel): boolean {
  const set = prefs?.[category]?.[channel];
  if (typeof set === 'boolean') return set;
  return !(category === 'news' && channel === 'email');
}

/** Which category a 🔔 notification kind belongs to. Keep in step with notif_category() in email-templates.sql. */
export const KIND_CATEGORY: Record<string, CommCategory> = {
  trip_invite: 'trips',
  comment_reply: 'trips',
  todo: 'trips',
  trip_check: 'trips',
  email_import: 'trips',
  points_watch: 'points',
  friend_request: 'friends',
  friend_accepted: 'friends',
  message: 'messages',
  flight_share: 'friends',
  flight_follow: 'friends',
  flight: 'flight_day',
  fare_alert: 'fare_deals',
  points_alert: 'fare_deals',
  price_drop: 'price_drops',
  entry: 'travel_docs',
  news: 'news',
};

export const categoryLabel = (c: CommCategory) => COMM_CATEGORIES.find((x) => x.id === c)?.label ?? c;

// ── The templates ──────────────────────────────────────────────────────────────────────────────────────

export type EmailGroup = 'account' | 'welcome' | 'trips' | 'alerts' | 'bookings' | 'support' | 'business' | 'news';
export const EMAIL_GROUPS: { id: EmailGroup; label: string }[] = [
  { id: 'account', label: 'Account and security' },
  { id: 'welcome', label: 'Welcome' },
  { id: 'trips', label: 'Trips and friends' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'bookings', label: 'Forwarded bookings' },
  { id: 'support', label: 'Help and support' },
  { id: 'business', label: 'Businesses' },
  { id: 'news', label: 'News and announcements' },
];

export type EmailVar = { name: string; sample: string; about: string; block?: boolean };

export type EmailTemplateDef = {
  key: string;
  group: EmailGroup;
  name: string;
  /** When it sends, in plain words, for the admin list. */
  when: string;
  /** Null = an account email: always sends, no unsubscribe link (sign-in links, codes, replies to something they did). */
  category: CommCategory | null;
  /** Account emails can't be switched off: people couldn't sign in. */
  locked?: boolean;
  /** Sent through Supabase's Send Email Hook (needs the hook switched on in Supabase). */
  auth?: boolean;
  /** Not wired to anything yet (kept so its words are ready). */
  soon?: string;
  from: 'hello' | 'alerts' | 'plans' | 'support';
  subject: string;
  body: string;
  vars: EmailVar[];
};

const FIRST: EmailVar = { name: 'first_name', sample: 'Jess', about: 'Their first name, or “there” when we don’t know it' };
const SITE_VAR: EmailVar = { name: 'site', sample: 'https://getmethere.travel', about: 'The site address' };
const TRIP_VARS: EmailVar[] = [
  FIRST,
  { name: 'who', sample: 'Sam K.', about: 'The person who did it' },
  { name: 'trip', sample: 'Lisbon in May', about: 'The trip’s name' },
  { name: 'detail', sample: 'Say if you’re going, maybe or can’t make it.', about: 'The short line from the notification' },
  { name: 'link', sample: 'https://getmethere.travel/trips/abc', about: 'Where the button goes' },
];

export const EMAIL_TEMPLATES: EmailTemplateDef[] = [
  // Account (Supabase Auth through the Send Email Hook)
  {
    key: 'auth_signup',
    group: 'account',
    name: 'Confirm your email',
    when: 'Someone creates an account (when “Confirm email” is on in Supabase).',
    category: null,
    locked: true,
    auth: true,
    from: 'hello',
    subject: 'Confirm your email for getmethere.travel',
    body: `# Welcome aboard, {{first_name}}

Tap the button to confirm this is your email and finish setting up your account.

[Confirm my email]({{confirm_url}})

Or type this code: **{{code}}**

If you didn’t sign up, you can ignore this email.`,
    vars: [
      FIRST,
      { name: 'confirm_url', sample: 'https://getmethere.travel/auth/confirm?token=sample', about: 'The confirm link' },
      { name: 'code', sample: '482913', about: 'The 6-digit code' },
      { name: 'email', sample: 'jess@example.com', about: 'Their email address' },
    ],
  },
  {
    key: 'auth_recovery',
    group: 'account',
    name: 'Reset your password',
    when: 'Someone taps “Forgot password”.',
    category: null,
    locked: true,
    auth: true,
    from: 'hello',
    subject: 'Reset your getmethere.travel password',
    body: `# Reset your password

We got a request to reset the password for {{email}}. Tap the button to choose a new one. The link works for an hour.

[Choose a new password]({{confirm_url}})

Didn’t ask for this? You can ignore this email: your password stays the same.`,
    vars: [
      FIRST,
      { name: 'confirm_url', sample: 'https://getmethere.travel/reset-password?token=sample', about: 'The reset link' },
      { name: 'code', sample: '482913', about: 'The 6-digit code' },
      { name: 'email', sample: 'jess@example.com', about: 'Their email address' },
    ],
  },
  {
    key: 'auth_magiclink',
    group: 'account',
    name: 'Sign-in link',
    when: 'Someone asks for a sign-in link instead of a password.',
    category: null,
    locked: true,
    auth: true,
    from: 'hello',
    subject: 'Your getmethere.travel sign-in link',
    body: `# Sign in to getmethere.travel

Tap the button to sign in. The link works once, for an hour.

[Sign me in]({{confirm_url}})

Or type this code: **{{code}}**

If you didn’t ask for this, you can ignore this email.`,
    vars: [
      FIRST,
      { name: 'confirm_url', sample: 'https://getmethere.travel/auth/confirm?token=sample', about: 'The sign-in link' },
      { name: 'code', sample: '482913', about: 'The 6-digit code' },
      { name: 'email', sample: 'jess@example.com', about: 'Their email address' },
    ],
  },
  {
    key: 'auth_invite',
    group: 'account',
    name: 'Invited to join',
    when: 'An admin makes their account from Admin → Users → Create user (or invites them from Supabase).',
    category: null,
    locked: true,
    auth: true,
    from: 'hello',
    subject: 'You’re invited to getmethere.travel',
    body: `# You’re invited

You’ve been invited to plan trips on getmethere.travel. Tap the button to set up your account.

[Accept the invite]({{confirm_url}})`,
    vars: [
      FIRST,
      { name: 'confirm_url', sample: 'https://getmethere.travel/auth/confirm?token=sample', about: 'The invite link' },
      { name: 'email', sample: 'jess@example.com', about: 'Their email address' },
    ],
  },
  {
    key: 'auth_email_change',
    group: 'account',
    name: 'Confirm a new email',
    when: 'Someone changes their account email (sent to the new address, and to the old one if Secure email change is on).',
    category: null,
    locked: true,
    auth: true,
    from: 'hello',
    subject: 'Confirm your new email address',
    body: `# Confirm your email change

Tap the button to change your getmethere.travel email from {{email}} to {{new_email}}.

[Confirm the change]({{confirm_url}})

Or type this code: **{{code}}**

Didn’t ask for this? Ignore this email and reset your password to be safe.`,
    vars: [
      FIRST,
      { name: 'confirm_url', sample: 'https://getmethere.travel/auth/confirm?token=sample', about: 'The confirm link' },
      { name: 'code', sample: '482913', about: 'The 6-digit code' },
      { name: 'email', sample: 'jess@example.com', about: 'The current email' },
      { name: 'new_email', sample: 'jess@work.com', about: 'The new email' },
    ],
  },
  {
    key: 'auth_reauth',
    group: 'account',
    name: 'Confirm it’s you',
    when: 'Someone changes their password and Supabase asks them to confirm first.',
    category: null,
    locked: true,
    auth: true,
    from: 'hello',
    subject: '{{code}} is your getmethere.travel code',
    body: `# Confirm it’s you

Type this code to carry on:

# {{code}}

If you didn’t ask for this, reset your password.`,
    vars: [FIRST, { name: 'code', sample: '482913', about: 'The 6-digit code' }],
  },
  {
    key: 'auth_notice',
    group: 'account',
    name: 'Security notice',
    when: 'The password or email changed, or sign-in methods changed (only if those notices are on in Supabase).',
    category: null,
    locked: true,
    auth: true,
    from: 'hello',
    subject: 'Your getmethere.travel account: {{what}}',
    body: `# {{what}}

Hi {{first_name}}, this is a note to say: {{what_detail}}

If this was you, there’s nothing to do. If it wasn’t, reset your password now.

[Reset my password]({{site}}/sign-in?mode=forgot)`,
    vars: [
      FIRST,
      { name: 'what', sample: 'Password changed', about: 'What changed, short' },
      { name: 'what_detail', sample: 'your password was just changed.', about: 'What changed, as a sentence' },
      SITE_VAR,
    ],
  },
  {
    key: 'sender_code',
    group: 'account',
    name: 'Code for a forwarding email',
    when: 'Someone adds an extra email to forward bookings from (Settings).',
    category: null,
    locked: true,
    from: 'plans',
    subject: '{{code}} is your getmethere.travel code',
    body: `# Your code is {{code}}

Type it in getmethere.travel to forward bookings from this address. It works for 30 minutes.

If you didn’t ask for this, you can ignore this email.`,
    vars: [{ name: 'code', sample: '482913', about: 'The 6-digit code' }],
  },

  // News
  {
    key: 'news',
    group: 'news',
    name: 'Message to everyone',
    when: 'An admin sends a message from Admin → Messages with email ticked. Only people who opted in to News and tips by email get it.',
    category: 'news',
    from: 'hello',
    subject: '{{headline}}',
    body: `# {{headline}}

Hi {{first_name}},

{{detail}}

[Take a look]({{link}})`,
    vars: [
      FIRST,
      { name: 'headline', sample: 'Trip drafts are now twice as fast', about: 'The message title' },
      { name: 'detail', sample: 'We rebuilt the AI planner so a full draft lands in about 30 seconds.', about: 'The message' },
      { name: 'link', sample: 'https://getmethere.travel/trips/ai', about: 'Where the button goes' },
    ],
  },
  // Welcome
  {
    key: 'welcome',
    group: 'welcome',
    name: 'Welcome',
    when: 'Once, the first time someone new opens the app after signing up.',
    category: null,
    from: 'hello',
    subject: 'Welcome to getmethere.travel, {{first_name}}',
    body: `# Welcome, {{first_name}}

Thanks for joining. Here’s how to get the most out of it:

- **Plan a trip with AI:** say where and when, and get a day-by-day draft in a minute.
- **Forward your bookings:** flights and hotels go straight onto your trip.
- **Plan with friends:** invite them, vote on plans and split costs.

[Start your first trip]({{site}}/trips/new)

Questions? Just reply to this email.`,
    vars: [FIRST, SITE_VAR],
  },

  // Trips and friends (from the 🔔 feed)
  {
    key: 'trip_invite',
    group: 'trips',
    name: 'Trip invite',
    when: 'Someone adds them to a trip.',
    category: 'trips',
    from: 'hello',
    subject: '{{who}} invited you to {{trip}}',
    body: `# {{who}} invited you to {{trip}}

{{detail}}

[See the trip]({{link}})`,
    vars: TRIP_VARS,
  },
  {
    key: 'comment_reply',
    group: 'trips',
    name: 'Reply in trip chat',
    when: 'Someone replies to them in trip chat and they haven’t seen it in the app after 15 minutes.',
    category: 'trips',
    from: 'hello',
    subject: '{{who}} replied on {{trip}}',
    body: `# {{who}} replied on {{trip}}

“{{detail}}”

[Reply]({{link}})`,
    vars: TRIP_VARS,
  },
  {
    key: 'todo',
    group: 'trips',
    name: 'To-do given to you',
    when: 'Someone gives them a to-do on a trip and they haven’t seen it in the app after 15 minutes.',
    category: 'trips',
    from: 'hello',
    subject: '{{who}} gave you a to-do on {{trip}}',
    body: `# A to-do for you

{{who}} gave you a to-do on {{trip}}:

**{{detail}}**

[Open the trip]({{link}})`,
    vars: TRIP_VARS,
  },
  {
    key: 'friend_request',
    group: 'trips',
    name: 'Travel friend request',
    when: 'Someone asks to be their travel friend.',
    category: 'friends',
    from: 'hello',
    subject: '{{who}} wants to be travel friends',
    body: `# {{who}} wants to be travel friends

Travel friends can see each other’s trips and add each other to plans.

[Say yes or no]({{link}})`,
    vars: TRIP_VARS.filter((v) => v.name !== 'trip'),
  },
  {
    key: 'friend_accepted',
    group: 'trips',
    name: 'Friend request accepted',
    when: 'Someone says yes to their travel friend request.',
    category: 'friends',
    from: 'hello',
    subject: '{{who}} is now your travel friend',
    body: `# {{who}} is now your travel friend

You can see each other’s trips and add each other to plans.

[See their profile]({{link}})`,
    vars: TRIP_VARS.filter((v) => v.name !== 'trip'),
  },
  {
    key: 'message',
    group: 'trips',
    name: 'New message from a travel friend',
    when: 'A travel friend messages them and they haven’t read it in the app after 15 minutes (one email per chat until they read it).',
    category: 'messages',
    from: 'hello',
    subject: '{{who}} sent you a message',
    body: `# {{who}} sent you a message

“{{detail}}”

[Reply]({{link}})`,
    vars: TRIP_VARS.filter((v) => v.name !== 'trip').map((v) => (v.name === 'detail' ? { ...v, sample: 'Are you still thinking about Lisbon in May?', about: 'The latest message (first 160 characters)' } : v)),
  },
  {
    key: 'flight_share',
    group: 'trips',
    name: 'A friend shares their flights',
    when: 'A travel friend starts sharing their flight updates with them.',
    category: 'friends',
    from: 'hello',
    subject: '{{who}} is sharing their flights with you',
    body: `# {{who}} is sharing their flights with you

{{detail}}

[See their flights]({{link}})`,
    vars: TRIP_VARS.filter((v) => v.name !== 'trip'),
  },

  // Alerts
  {
    key: 'fare_alert',
    group: 'alerts',
    name: 'Fare alert match',
    when: 'The daily fare check finds new fares for one of their alerts (at most one a day per alert).',
    category: 'fare_deals',
    from: 'alerts',
    subject: '{{headline}}',
    body: `# {{headline}}

New fares for your alert {{route}}.

{{fares}}

Fares are the lowest travellers found in the last few days, so check the price before you book.

[Change or pause this alert]({{site}}/alerts)`,
    vars: [
      { name: 'headline', sample: '3 fares to Lisbon from $412', about: 'The subject line we build' },
      { name: 'route', sample: 'SAN → Lisbon', about: 'The alert’s route' },
      { name: 'fares', sample: '', about: 'The fare cards', block: true },
      SITE_VAR,
    ],
  },
  {
    key: 'fare_alert_test',
    group: 'alerts',
    name: 'Fare alert test',
    when: 'Someone taps “Send test” on an alert.',
    category: null,
    from: 'alerts',
    subject: 'Test: {{headline}}',
    body: `# Test: {{headline}}

{{intro}}

{{fares}}

This is a test. Real matches look just like this.

[Change or pause this alert]({{site}}/alerts)`,
    vars: [
      { name: 'headline', sample: 'fare alert SAN → Lisbon', about: 'What the alert is' },
      { name: 'intro', sample: 'A test of your fare alert SAN → Lisbon, with fares from today.', about: 'The first line' },
      { name: 'fares', sample: '', about: 'The fare cards', block: true },
      SITE_VAR,
    ],
  },
  {
    key: 'flight_day',
    group: 'alerts',
    name: 'Flight day update',
    when: 'Check-in reminders, time to leave, gate changes, delays, cancellations and landings for their own flights.',
    category: 'flight_day',
    from: 'alerts',
    subject: '{{headline}}',
    body: `# {{headline}}

{{detail}}

[Open your trip]({{link}})

Change which flight alerts you get on your [Alerts page]({{site}}/alerts).`,
    vars: [
      { name: 'headline', sample: 'UA 1234 to Denver is delayed 1h 15m', about: 'What happened' },
      { name: 'detail', sample: 'Now leaves 9:45 AM from gate C12.', about: 'The details' },
      { name: 'link', sample: 'https://getmethere.travel/trips/abc', about: 'The trip' },
      SITE_VAR,
    ],
  },
  {
    key: 'flight_share_update',
    group: 'alerts',
    name: 'Family flight update',
    when: 'Someone who shares their flights with family by email takes off, lands or is delayed.',
    category: null,
    from: 'alerts',
    subject: '{{headline}}',
    body: `# {{headline}}

{{detail}}

[See {{who}}’s flights]({{link}})

{{who}} shares flight updates with you on getmethere.travel. [Stop these emails]({{stop_link}})`,
    vars: [
      { name: 'headline', sample: 'Sam’s flight to Denver landed', about: 'What happened' },
      { name: 'detail', sample: 'UA 1234 landed at 11:02 AM local time.', about: 'The details' },
      { name: 'who', sample: 'Sam', about: 'The traveller’s first name' },
      { name: 'link', sample: 'https://getmethere.travel/follow/abc', about: 'Their flights page' },
      { name: 'stop_link', sample: 'https://getmethere.travel/follow/abc?stop=1', about: 'Stops these emails' },
    ],
  },
  {
    key: 'flight_share_invite',
    group: 'alerts',
    name: 'Family flight sharing invite',
    when: 'Someone adds a family member by email to “Share my flights”.',
    category: null,
    from: 'alerts',
    subject: '{{who}} wants to share their flights with you',
    body: `# {{who}} wants to share their flights with you

{{greeting}}{{who}} uses getmethere.travel to plan trips and would like you to know when their flights take off and land, and if one is delayed or cancelled.

Say yes and we’ll email you on those days only. You can stop any time.

[Yes, send me updates]({{confirm_link}})

Not for you? Ignore this email and you won’t hear from us.`,
    vars: [
      { name: 'who', sample: 'Sam', about: 'The traveller’s first name' },
      { name: 'greeting', sample: 'Hi Mum, ', about: '“Hi <name>, ” when we have a name, else empty' },
      { name: 'confirm_link', sample: 'https://getmethere.travel/follow/abc?confirm=1', about: 'The yes button' },
    ],
  },
  {
    key: 'price_drop',
    group: 'alerts',
    name: 'Price drop',
    when: 'A flight or stay they booked gets cheaper (price watch).',
    category: 'price_drops',
    from: 'alerts',
    subject: '{{headline}}',
    body: `# {{headline}}

{{detail}}

[See the price]({{link}})`,
    vars: [
      { name: 'headline', sample: 'Your stay at Hotel Lisboa dropped $64', about: 'What dropped' },
      { name: 'detail', sample: 'Now $412 for 3 nights. You paid $476. If you can cancel for free, rebook and save.', about: 'The details' },
      { name: 'link', sample: 'https://getmethere.travel/trips/abc', about: 'Where the button goes' },
    ],
  },
  {
    key: 'trip_check',
    group: 'trips',
    name: 'Trip check alert',
    when: 'The daily Trip check finds something new to sort out on an upcoming trip (Explorer and up).',
    category: 'trips',
    from: 'plans',
    subject: '{{headline}}',
    body: `# {{headline}}

{{detail}}

[Open the trip]({{link}})

Fine as it is (staying with friends, a night bus)? Mark it fine in Trip check and we won’t bring it up again.`,
    vars: [
      { name: 'headline', sample: 'Lisbon in May: 2 things to sort out', about: 'The subject line we build' },
      { name: 'detail', sample: 'Nowhere to stay for 2 nights · No way from Lisbon to Porto', about: 'The problems' },
      { name: 'link', sample: 'https://getmethere.travel/trips/abc', about: 'The trip' },
    ],
  },
  {
    key: 'points_watch',
    group: 'alerts',
    name: 'Points watch',
    when: 'A transfer bonus for their points, a card offer that went up, or points about to expire (Jetsetter).',
    category: 'points',
    from: 'alerts',
    subject: '{{headline}}',
    body: `# {{headline}}

{{detail}}

[Take a look]({{link}})`,
    vars: [
      { name: 'headline', sample: '40% bonus: Chase → Virgin Atlantic Flying Club', about: 'The subject line we build' },
      { name: 'detail', sample: '13 days left. Usually 30%.', about: 'The details' },
      { name: 'link', sample: 'https://getmethere.travel/rewards/bonuses', about: 'Where the button goes' },
    ],
  },
  {
    key: 'entry',
    group: 'alerts',
    name: 'Visa and passport reminder',
    when: 'An upcoming trip needs a visa, an eTA, or a passport with more time left.',
    category: 'travel_docs',
    from: 'alerts',
    subject: '{{headline}}',
    body: `# {{headline}}

{{detail}}

[Check your trip]({{link}})

Rules change, so always check the official government site before you go.`,
    vars: [
      { name: 'headline', sample: 'Lisbon in May: you need an ETIAS', about: 'The reminder' },
      { name: 'detail', sample: 'US passport holders need an ETIAS for Portugal from late 2026. Apply at least a few days before you fly.', about: 'The details' },
      { name: 'link', sample: 'https://getmethere.travel/trips/abc', about: 'The trip' },
    ],
  },

  // Forwarded bookings (replies to an email they sent us)
  ...(
    [
      ['import_ready', 'Booking read', 'We read their forwarded booking.', 'We found {{plans}}{{files_line}}. Open the trip to review and add them.'],
      ['import_not_travel', 'No booking found', 'A forwarded email had no booking in it.', 'We couldn’t find a booking in this email{{files_saved}}.'],
      ['import_no_credits', 'Out of Travel credits', 'A forwarded email couldn’t be read: no Travel credits left.', 'You’re out of Travel credits (we let email reads go a little below zero, and that’s used up), so we couldn’t read this one{{files_saved}}. Top up and forward it again.'],
      ['import_statement', 'Wallet balances updated', 'A forwarded loyalty statement updated their Wallet.', 'We updated {{plans}} in your Wallet from this statement.'],
      ['import_needs_plan', 'Needs a paid plan', 'A forwarded email came from someone on the Free or Traveller plan.', 'Reading booking emails comes with Explorer and Jetsetter{{files_saved}}.'],
    ] as const
  ).map(
    ([key, name, when, line]): EmailTemplateDef => ({
      key,
      group: 'bookings',
      name,
      when,
      category: null,
      from: 'plans',
      subject: 'Re: {{subject}}',
      body: line,
      vars: [
        { name: 'subject', sample: 'Your United flight confirmation', about: 'The forwarded email’s subject' },
        { name: 'plans', sample: '2 plans', about: 'How many plans (or balances) we found' },
        { name: 'files_line', sample: ' and saved 1 file', about: '“ and saved N files”, or empty' },
        { name: 'files_saved', sample: ', but saved 1 file to the trip', about: 'The files note, or empty' },
      ],
    }),
  ),

  // Support
  {
    key: 'support_reply',
    group: 'support',
    name: 'Support reply',
    when: 'An admin replies to a support ticket.',
    category: null,
    from: 'support',
    subject: 'Re: {{subject}} [#{{number}}]',
    body: `# We replied to your message

{{message}}

[See the conversation]({{link}})

You can reply on that page. Ticket #{{number}}.`,
    vars: [
      { name: 'subject', sample: 'Can’t add my flight', about: 'The ticket subject' },
      { name: 'number', sample: '1042', about: 'Ticket number' },
      { name: 'message', sample: 'Thanks for flagging this! It’s fixed now: try adding the flight again.', about: 'The reply' },
      { name: 'link', sample: 'https://getmethere.travel/support/abc?key=xyz', about: 'The private ticket link' },
    ],
  },
  {
    key: 'support_new',
    group: 'support',
    name: 'New support message (to you)',
    when: 'Someone opens a support ticket or writes back. Goes to SUPPORT_INBOX, or every admin.',
    category: null,
    from: 'support',
    subject: '[#{{number}}] {{subject}}',
    body: `# New message on #{{number}}

From {{name}} ({{email}}), about {{topic}}:

{{message}}

[Open in Admin]({{link}})`,
    vars: [
      { name: 'subject', sample: 'Can’t add my flight', about: 'The ticket subject' },
      { name: 'number', sample: '1042', about: 'Ticket number' },
      { name: 'name', sample: 'Jess', about: 'Their name' },
      { name: 'email', sample: 'jess@example.com', about: 'Their email' },
      { name: 'topic', sample: 'trips', about: 'The topic they picked' },
      { name: 'message', sample: 'When I add UA 1234 nothing happens.', about: 'What they wrote' },
      { name: 'link', sample: 'https://getmethere.travel/admin/support/abc', about: 'The ticket in Admin' },
    ],
  },

  // Businesses
  {
    key: 'business_code',
    group: 'business',
    name: 'Business claim code',
    when: 'A business owner checks their email to claim a listing.',
    category: null,
    locked: true,
    from: 'hello',
    subject: '{{code}} is your code for {{place}}',
    body: `# Your code is {{code}}

Type it on the claim page to verify that you run {{place}}. It works for 30 minutes.

If you didn’t ask for this, you can ignore this email: nothing changes without the code.`,
    vars: [
      { name: 'code', sample: '482913', about: 'The 6-digit code' },
      { name: 'place', sample: 'Café Lisboa', about: 'The business' },
    ],
  },
];

export const templateDef = (key: string) => EMAIL_TEMPLATES.find((t) => t.key === key);

/** The footer every email shares; an admin can edit it in Admin → Emails (key "layout"). */
export const DEFAULT_FOOTER = 'getmethere.travel · Plan trips with friends';

// ── Rendering ──────────────────────────────────────────────────────────────────────────────────────────

export const BRAND = { teal: '#0E9F8B', ink: '#111111', muted: '#6B6B6B', line: '#E7E7E7', bg: '#F4F5F4' };

/** A variable is plain text, or a block with its own HTML (fare cards) and plain text. */
export type VarValue = string | { html: string; text: string };
export type EmailVars = Record<string, VarValue | undefined>;

export type Rendered = { subject: string; html: string; text: string };

export type LayoutOptions = {
  /** The footer line (address etc). */
  footer?: string;
  /** Why they got it, one short sentence. */
  reason?: string;
  /** One-click unsubscribe for this category. */
  unsubscribeUrl?: string;
  /** Settings → Notifications. */
  settingsUrl?: string;
  /** Category label for the unsubscribe line. */
  categoryLabel?: string;
  test?: boolean;
};

export const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const textOf = (v: VarValue | undefined) => (v === undefined ? '' : typeof v === 'string' ? v : v.text);

/** {{name}} → value, as plain text. */
export function fillText(s: string, vars: EmailVars): string {
  return s.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (_, k: string) => textOf(vars[k]));
}

/** Names used in a subject/body that the template doesn't offer (typos), for the editor. */
export function unknownVars(text: string, def: EmailTemplateDef): string[] {
  const known = new Set(def.vars.map((v) => v.name).concat('site'));
  const out = new Set<string>();
  for (const m of text.matchAll(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi)) if (!known.has(m[1])) out.add(m[1]);
  return [...out];
}

const safeUrl = (u: string) => (/^(https?:\/\/|mailto:)/i.test(u.trim()) || /^\{\{ ?\./.test(u.trim()) ? u.trim() : '');

/** Inline bits of a line: **bold**, [link](url), with variables filled and everything escaped. */
function inlineHtml(line: string, vars: EmailVars): string {
  const filled = fillText(line, vars);
  let out = '';
  let last = 0;
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  for (const m of filled.matchAll(re)) {
    out += escapeHtml(filled.slice(last, m.index));
    if (m[1] !== undefined) {
      const url = safeUrl(m[2]);
      out += url ? `<a href="${escapeHtml(url)}" style="color:${BRAND.teal};text-decoration:underline">${escapeHtml(m[1])}</a>` : escapeHtml(m[1]);
    } else {
      out += `<strong>${escapeHtml(m[3])}</strong>`;
    }
    last = (m.index ?? 0) + m[0].length;
  }
  return out + escapeHtml(filled.slice(last));
}

function inlineText(line: string, vars: EmailVars): string {
  return fillText(line, vars)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, url: string) => `${label} (${url})`)
    .replace(/\*\*([^*]+)\*\*/g, '$1');
}

type Block = { kind: 'h'; line: string } | { kind: 'p'; lines: string[] } | { kind: 'ul'; items: string[] } | { kind: 'button'; label: string; url: string } | { kind: 'var'; name: string };

function parse(body: string, vars: EmailVars): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: 'p', lines: para });
    if (list.length) blocks.push({ kind: 'ul', items: list });
    para = [];
    list = [];
  };
  for (const raw of body.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const button = line.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    const blockVar = line.match(/^\{\{\s*([a-z0-9_]+)\s*\}\}$/i);
    if (line.startsWith('# ')) {
      flush();
      blocks.push({ kind: 'h', line: line.slice(2) });
    } else if (button) {
      flush();
      blocks.push({ kind: 'button', label: button[1], url: button[2] });
    } else if (blockVar && typeof vars[blockVar[1]] === 'object') {
      flush();
      blocks.push({ kind: 'var', name: blockVar[1] });
    } else if (/^[-•]\s+/.test(line)) {
      if (para.length) {
        blocks.push({ kind: 'p', lines: para });
        para = [];
      }
      list.push(line.replace(/^[-•]\s+/, ''));
    } else {
      if (list.length) {
        blocks.push({ kind: 'ul', items: list });
        list = [];
      }
      para.push(line);
    }
  }
  flush();
  return blocks;
}

/** Subject + body + the shared layout → the email. */
export function renderEmail(t: { subject: string; body: string }, rawVars: EmailVars, opts: LayoutOptions = {}): Rendered {
  const vars: EmailVars = { site: 'https://getmethere.travel', first_name: 'there', ...rawVars };
  if (!textOf(vars.first_name).trim()) vars.first_name = 'there';
  const subject = `${opts.test ? '[Test] ' : ''}${fillText(t.subject, vars)}`.replace(/\s+/g, ' ').trim().slice(0, 200);
  const blocks = parse(t.body, vars);

  const htmlParts: string[] = [];
  const textParts: string[] = [];
  for (const b of blocks) {
    if (b.kind === 'h') {
      htmlParts.push(`<h1 style="font-size:22px;line-height:1.3;margin:0 0 14px;color:${BRAND.ink};font-weight:800">${inlineHtml(b.line, vars)}</h1>`);
      textParts.push(inlineText(b.line, vars));
    } else if (b.kind === 'p') {
      htmlParts.push(`<p style="font-size:15px;line-height:1.55;margin:0 0 14px;color:#333">${b.lines.map((l) => inlineHtml(l, vars)).join('<br/>')}</p>`);
      textParts.push(b.lines.map((l) => inlineText(l, vars)).join('\n'));
    } else if (b.kind === 'ul') {
      htmlParts.push(
        `<ul style="font-size:15px;line-height:1.55;margin:0 0 14px;padding-left:20px;color:#333">${b.items.map((i) => `<li style="margin:0 0 6px">${inlineHtml(i, vars)}</li>`).join('')}</ul>`,
      );
      textParts.push(b.items.map((i) => `- ${inlineText(i, vars)}`).join('\n'));
    } else if (b.kind === 'button') {
      const url = safeUrl(fillText(b.url, vars));
      const label = fillText(b.label, vars);
      if (!url) continue;
      htmlParts.push(
        `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:6px 0 18px"><tr><td style="border-radius:999px;background:${BRAND.teal}"><a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 22px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${escapeHtml(label)}</a></td></tr></table>`,
      );
      textParts.push(`${label}: ${url}`);
    } else {
      const v = vars[b.name];
      if (v && typeof v === 'object') {
        htmlParts.push(v.html);
        textParts.push(v.text);
      }
    }
  }

  const preheader = escapeHtml(textParts.slice(0, 2).join(' ').replace(/\s+/g, ' ').slice(0, 140));
  const why = [
    opts.reason ? escapeHtml(opts.reason) : '',
    opts.unsubscribeUrl ? `<a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:${BRAND.muted}">Unsubscribe${opts.categoryLabel ? ` from ${escapeHtml(opts.categoryLabel)} emails` : ''}</a>` : '',
    opts.settingsUrl ? `<a href="${escapeHtml(opts.settingsUrl)}" style="color:${BRAND.muted}">Email settings</a>` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const footer = escapeHtml(opts.footer ?? DEFAULT_FOOTER);

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
<tr><td style="padding:0 4px 14px"><a href="https://getmethere.travel" style="text-decoration:none;font-size:17px;font-weight:800;color:${BRAND.ink}"><span style="display:inline-block;width:22px;height:22px;line-height:22px;text-align:center;border-radius:6px;background:${BRAND.teal};color:#fff;font-size:13px;margin-right:6px;vertical-align:1px">✈</span>getmethere<span style="color:${BRAND.teal}">.travel</span></a>${opts.test ? `<span style="font-size:12px;font-weight:700;color:#B45309;margin-left:8px">TEST</span>` : ''}</td></tr>
<tr><td style="background:#ffffff;border:1px solid ${BRAND.line};border-radius:16px;padding:28px 26px">
${htmlParts.join('\n')}
</td></tr>
<tr><td style="padding:16px 6px 0;font-size:12px;line-height:1.6;color:${BRAND.muted}">${why ? `${why}<br/>` : ''}${footer}</td></tr>
</table></td></tr></table></body></html>`;

  const textFooter = [
    opts.reason ?? '',
    opts.unsubscribeUrl ? `Unsubscribe: ${opts.unsubscribeUrl}` : '',
    opts.settingsUrl ? `Email settings: ${opts.settingsUrl}` : '',
    opts.footer ?? DEFAULT_FOOTER,
  ].filter(Boolean);
  const text = `${opts.test ? '[TEST]\n\n' : ''}${textParts.join('\n\n')}\n\n--\n${textFooter.join('\n')}`;
  return { subject, html, text };
}

/** Fare cards for fare alert emails (block variable {{fares}}). */
export type FareCard = { toCity: string; price: string; dates: string; stops: string; airline: string; usual?: string; link: string };
export function fareBlock(fares: FareCard[]): { html: string; text: string } {
  return {
    html: fares
      .map(
        (f) => `<a href="${escapeHtml(f.link)}" style="display:block;text-decoration:none;color:${BRAND.ink};border:1px solid ${BRAND.line};border-radius:12px;padding:12px 14px;margin:0 0 8px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="font-size:16px;font-weight:700">${escapeHtml(f.toCity)}</td><td align="right" style="font-size:16px;font-weight:700;color:${BRAND.teal}">${escapeHtml(f.price)}</td></tr></table>
<div style="font-size:13px;color:${BRAND.muted};margin-top:2px">${escapeHtml([f.dates, f.stops, f.airline, f.usual ? `usually ${f.usual}` : ''].filter(Boolean).join(' · '))}</div>
<div style="font-size:13px;color:${BRAND.teal};margin-top:6px">See this fare →</div></a>`,
      )
      .join('\n'),
    text: fares.map((f) => `${f.toCity} ${f.price}${f.usual ? ` (usually ${f.usual})` : ''} · ${f.dates} · ${f.stops}\n${f.link}`).join('\n\n'),
  };
}

export const SAMPLE_FARES: FareCard[] = [
  { toCity: 'Lisbon', price: '$412', dates: 'May 3 – May 12', stops: '1 stop', airline: 'TAP Air Portugal', usual: '$690', link: 'https://getmethere.travel/flights' },
  { toCity: 'Porto', price: '$455', dates: 'May 5 – May 14', stops: '1 stop', airline: 'United', usual: '$720', link: 'https://getmethere.travel/flights' },
];

/** Sample values for the preview and test sends. */
export function sampleVars(def: EmailTemplateDef): EmailVars {
  const out: EmailVars = { site: 'https://getmethere.travel' };
  for (const v of def.vars) out[v.name] = v.block ? fareBlock(SAMPLE_FARES) : v.sample;
  return out;
}
