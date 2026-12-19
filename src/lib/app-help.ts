import { PRO_VISIBLE } from './pro-flag';
import { DEAL_ALERT_LIMIT, DOCS_PLANS, INVITE_PLANS, PLANS, POINTS_PLANS, POINTS_WATCH_PLANS, PRINT_PLANS, STATEMENT_PLANS, TRIP_CHECK_ALERT_PLANS, type Plan } from './plans';
import type { PlanId } from './types';

/**
 * The app help map: every feature someone might ask "where is…" or "can I…" about, the page it lives on, who can
 * use it and a one-line how-to. Ask AI answers "how do I use getmethere" questions from it (api/ask.ts: free,
 * instant answers with an Open card, and the app_help tool for mixed questions), and the Help centre (/support)
 * shows each line as a help article (/support/articles/<id>), grouped into topics (/support/topics/<group>).
 *
 * KEEP IT CURRENT: when you add, move or rename a feature (or change who can use it), add or fix its line here.
 * Plan gates come from the constants in plans.ts, so they follow the code. Only list what the code does today.
 *
 * Pure data (no app imports): api/ask.ts loads it on the server (npm run check:api).
 */
export type HelpGroup = 'account' | 'profile' | 'trips' | 'together' | 'ai' | 'flights' | 'points' | 'alerts' | 'explore' | 'pros';

export const HELP_GROUPS: { id: HelpGroup; label: string; note: string }[] = [
  { id: 'trips', label: 'Planning trips', note: 'Making a trip, adding plans, ideas, the itinerary and trip tools.' },
  { id: 'together', label: 'Travelling together', note: 'Inviting people, roles, chat, polls and splitting costs.' },
  { id: 'ai', label: '✨ AI and Travel credits', note: 'The AI trip planner, Ask AI and how Travel credits work.' },
  { id: 'profile', label: 'Your profile', note: 'Your public profile, travel map, badges and who sees what.' },
  { id: 'account', label: 'Account, plan and settings', note: 'Signing in, your plan and billing, preferences and your data.' },
  { id: 'flights', label: 'Flights and hotels', note: 'Searching flights and hotels, lounges, airports and booking.' },
  { id: 'points', label: 'Points, wallet and documents', note: 'Your cards and status, points tools and travel documents.' },
  { id: 'alerts', label: 'Alerts', note: 'Fare alerts, notifications and what we tell you about.' },
  { id: 'explore', label: 'Exploring', note: 'Cities, places, lists, sample days, guides and saving things.' },
  { id: 'pros', label: 'Planners and businesses', note: 'Tools for travel planners and claiming a business listing.' },
];

/** Help centre pages: /support/topics/<group> and /support/articles/<id>. */
export const helpTopicPath = (g: HelpGroup) => `/support/topics/${g}`;
export const helpArticlePath = (h: Pick<AppHelp, 'id'>) => `/support/articles/${h.id}`;

export type AppHelp = {
  id: string;
  /** What it's called on screen. */
  title: string;
  group: HelpGroup;
  /** The page it lives on. For `onTrip` features this is the fallback (My travel) when they aren't on a trip. */
  path: string;
  /** Where to find it, in the words on screen: "Settings → Travel info". */
  where: string;
  /** One or two sentences: how to do it. */
  how: string;
  /** Plans that can use it. Missing = every plan (signed in). */
  plans?: PlanId[];
  /** It lives on a trip page: Ask AI opens the trip they're on (at `tripTab`), else My travel. */
  onTrip?: boolean;
  tripTab?: 'itinerary' | 'ideas' | 'chat' | 'files' | 'budget' | 'settings' | 'tools' | 'recap';
  /** Words and phrases people use for it (lower case). Multi-word phrases count for more. */
  keywords: string[];
  /** A question people ask, as they'd type it (Help & support, Ask AI follow-ups). */
  ask: string;
  /**
   * Usually asked about a trip rather than the app ("how do I find cheap flights to Tokyo", "lounges at JFK"):
   * never answered from the map alone unless they name the app; the AI answers and can still show the page.
   */
  travel?: boolean;
};

const PAID = INVITE_PLANS;
/** Same as EMAIL_IMPORT_PLANS in email-import.ts (that file pulls in the app's data layer, so it can't load on the server). */
const EMAIL_IMPORT_PLANS_HELP: PlanId[] = ['explorer', 'jetsetter', 'planner'];

const ALL_HELP: AppHelp[] = [
  // ---------- Your profile ----------
  {
    id: 'profile',
    title: 'Your profile',
    group: 'profile',
    path: '/account',
    where: 'Account menu (your photo, top right) → your name, or the Profile tab on phones',
    how: 'Your profile shows your trips, travel map, numbers and badges the way others see them. Tap Edit to change it, or Share to send the link.',
    keywords: ['my profile', 'profile page', 'see my profile', 'view my profile', 'public profile', 'my page', 'travel map', 'my map', 'countries visited', 'where i have been'],
    ask: 'Where do I see my profile?',
  },
  {
    id: 'edit-profile',
    title: 'Edit your profile',
    group: 'profile',
    path: '/settings/profile',
    where: 'Settings → Profile',
    how: 'Change your name, username, photo, cover photo, home city and airport, travel style, Instagram and the countries you’ve been to, then Save profile.',
    keywords: ['edit profile', 'change my name', 'username', 'user name', 'handle', 'profile photo', 'profile picture', 'avatar', 'cover photo', 'home airport', 'home city', 'change my photo', 'instagram', 'bio', 'travel style', 'dream destinations', 'countries i have been'],
    ask: 'How do I change my profile photo?',
  },
  {
    id: 'customize-profile',
    title: 'Customize your profile',
    group: 'profile',
    path: '/settings/customize',
    where: 'Settings → Profile → ✨ Customize profile',
    how: 'Pick a picture, a ring around it, a title from a badge you’ve earned, up to three badges to pin first, and how city pins look on your map. Locked ones unlock with badges and ranks. Every pick saves straight away.',
    keywords: ['customize profile', 'customise profile', 'profile ring', 'avatar ring', 'profile title', 'badge title', 'pin badges', 'showcase', 'map pins', 'unlock', 'unlockables', 'locked pictures'],
    ask: 'How do I put a ring around my profile picture?',
  },
  {
    id: 'privacy',
    title: 'Who can see your profile',
    group: 'profile',
    path: '/settings/profile',
    where: 'Settings → Profile → Who can see your profile',
    how: 'Pick Public (anyone with your link), Travellers only (people signed in) or Travel friends (only your travel friends see your trips, lists and stats), then Save profile. Each trip also has its own sharing setting.',
    keywords: ['privacy', 'private profile', 'hide my profile', 'who can see', 'make private', 'make my profile private', 'public or private', 'hide my trips'],
    ask: 'Can I make my profile private?',
  },
  {
    id: 'badges',
    title: 'Travel badges',
    group: 'profile',
    path: '/account',
    where: 'Your profile → Badges',
    how: 'Badges level up as you travel: countries, cities, flights, trips and more. Open your profile and scroll to Badges, then See all.',
    keywords: ['badges', 'badge', 'achievements', 'rank', 'traveller rank', 'levels', 'avatar skins'],
    ask: 'How do I earn badges?',
  },
  {
    id: 'year',
    title: 'Year in travel',
    group: 'profile',
    path: '/year',
    where: 'Your profile → Year in travel',
    how: 'Your year in numbers: trips, countries, miles flown and favourite places, ready to share.',
    keywords: ['year in travel', 'year in review', 'wrapped', 'my year', 'travel stats', 'yearly recap'],
    ask: 'Where is my year in travel?',
  },
  {
    id: 'people',
    title: 'Travel friends and following',
    group: 'profile',
    path: '/people',
    where: 'Account menu → People',
    how: 'Add travel friends (people you plan with) and follow travellers whose trips you like. Find people by name or invite them by email.',
    keywords: ['travel friends', 'add friends', 'add a friend', 'find friends', 'follow', 'followers', 'following', 'find people', 'friend request', 'unfollow'],
    ask: 'How do I add a travel friend?',
  },
  {
    id: 'messages',
    title: 'Messages',
    group: 'profile',
    path: '/messages',
    where: 'The 💬 at the top of the page (your latest chats; reply right there, See all for the full page), or Message on a travel friend’s profile',
    how: 'Message any travel friend, free on every plan. Only travel friends can message each other. Tap 💬 to read and reply without leaving the page, ✎ to start a new chat. On the full chat page, ⋯ lets you mute, report, block or delete it; tap a message to unsend it or report it.',
    keywords: ['message', 'messages', 'dm', 'direct message', 'chat with a friend', 'send a message', 'inbox', 'unsend', 'mute chat'],
    ask: 'How do I message a friend?',
  },
  {
    id: 'block-report',
    title: 'Block or report someone',
    group: 'profile',
    path: '/messages',
    where: '⋯ on their profile or in your chat with them',
    how: 'Tap ⋯, then Report or Block. Blocking ends your travel friendship and stops messages both ways; they aren’t told. Unblock from the same ⋯ menu on their profile.',
    keywords: ['block', 'unblock', 'report', 'report someone', 'harassment', 'spam message', 'block a user'],
    ask: 'How do I block someone?',
  },

  // ---------- Account, plan and settings ----------
  {
    id: 'settings',
    title: 'Settings',
    group: 'account',
    path: '/settings/profile',
    where: 'Account menu → Settings',
    how: 'Settings has six tabs: Profile, Travel info, Wallet, Notifications, Preferences and Account.',
    keywords: ['settings', 'my settings', 'account settings', 'preferences page'],
    ask: 'Where are my settings?',
  },
  {
    id: 'email-password',
    title: 'Change email or password',
    group: 'account',
    path: '/settings/account',
    where: 'Settings → Account',
    how: 'Change the email you sign in with or your password under Settings → Account. Forgot it? Use Forgot password on the sign-in page.',
    keywords: ['change email', 'change my email', 'change password', 'reset password', 'forgot password', 'new password', 'sign in email', 'login email'],
    ask: 'How do I change my password?',
  },
  {
    id: 'delete-account',
    title: 'Delete your account or download your data',
    group: 'account',
    path: '/settings/account',
    where: 'Settings → Account',
    how: 'Download my data saves everything you’ve added as a file. Delete my account removes it for good (you type your email to confirm); trips you share with others pass to another planner on them.',
    keywords: ['delete my account', 'delete account', 'close my account', 'remove my account', 'cancel account', 'download my data', 'export my data', 'my data', '!gdpr'],
    ask: 'How do I delete my account?',
  },
  {
    id: 'sign-out',
    title: 'Sign out',
    group: 'account',
    path: '/settings/account',
    where: 'Account menu → Sign out, or Settings → Account',
    how: 'Open the account menu (your photo, top right) and tap Sign out.',
    keywords: ['sign out', 'log out', '!logout', 'signout'],
    ask: 'How do I sign out?',
  },
  {
    id: 'display',
    title: 'Dark mode, units, currency and time format',
    group: 'account',
    path: '/settings/preferences',
    where: 'Settings → Preferences (dark mode is also in the account menu)',
    how: 'Pick light or dark, 12 or 24 hour times, date order, miles or km and your currency. Prices and distances across the app follow it.',
    keywords: ['dark mode', 'light mode', 'theme', 'night mode', 'units', 'miles or km', 'kilometres', 'kilometers', 'celsius', 'fahrenheit', '24 hour', '12 hour', 'time format', 'date format', 'my currency', 'change currency', 'display'],
    ask: 'How do I switch to dark mode?',
  },
  {
    id: 'notify',
    title: 'Emails and notifications',
    group: 'account',
    path: '/settings/notifications',
    where: 'Settings → Notifications',
    how: 'Choose what we send you and how (email, push or just the 🔔). Turn off emails you don’t want there.',
    keywords: ['notifications', 'notification settings', 'stop emails', 'unsubscribe', 'too many emails', 'push notifications', 'email settings', 'turn off emails', 'turn off notifications'],
    ask: 'How do I stop the emails?',
  },
  {
    id: 'plan',
    title: 'Your plan and billing',
    group: 'account',
    path: '/settings/account',
    where: 'Account menu → Plan & billing (Settings → Account)',
    how: 'See the plan you’re on, what it includes, your Travel credits and this month’s free uses. Compare plans on the Pricing page.',
    keywords: ['my plan', 'which plan', 'what plan', 'plan and billing', 'billing', 'subscription', 'upgrade', 'downgrade', 'cancel my plan', 'cancel subscription', 'renewal', 'receipt', 'invoice', 'how much does it cost', 'paid plan', 'free plan', 'pricing', 'price of the app'],
    ask: 'What plan am I on?',
  },
  {
    id: 'pricing',
    title: 'Plans and pricing',
    group: 'account',
    path: '/pricing',
    where: 'Pricing page (footer, or Plan & billing → Compare plans)',
    how: 'Free (3 trips, search and booking links), Traveller, Explorer and Jetsetter (founding prices $19, $39 and $79 a year, locked while you stay subscribed; later $24, $49 and $99), side by side with what each unlocks.',
    keywords: ['plans', 'pricing', 'prices', 'compare plans', 'what do i get', 'is it free', 'how much', 'cost of', 'premium', 'pro plan', 'traveller plan', 'explorer plan', 'jetsetter'],
    ask: 'What do the paid plans include?',
  },
  {
    id: 'support',
    title: 'Help & support',
    group: 'account',
    path: '/support/contact',
    where: 'Account menu → Help & support → Contact support, or the footer on any page',
    how: 'Help & support has help articles by topic. To reach a person, tap Contact support and send a question, a problem or an idea; your requests and our replies stay on that page.',
    keywords: ['support', 'contact', 'contact you', 'contact us', 'help', 'report a bug', 'bug', 'problem with the app', 'something is broken', 'talk to a person', 'customer service', 'feedback', 'suggestion', 'feature request'],
    ask: 'How do I contact support?',
  },
  {
    id: 'legal',
    title: 'Privacy, terms and legal pages',
    group: 'account',
    path: '/legal',
    where: 'Footer → Privacy, Terms, Cookies or Legal (also Settings → Account and Help & support)',
    how: 'Read the privacy policy, terms of service, cookies, affiliate disclosure, AI and credits terms, payments and refunds, and community rules. Each starts with a short version. To change your answer on the cookie banner, tap Cookie choices at the bottom of any page.',
    keywords: ['privacy', 'privacy policy', 'terms', 'terms of service', 'terms and conditions', 'cookies', 'cookie policy', 'legal', 'gdpr', 'ccpa', 'refund policy', 'refunds', 'affiliate', 'affiliate disclosure', 'community rules', 'community guidelines', 'do you sell my data', 'my data', 'cookie banner', 'cookie choices', 'tracking', 'opt out of tracking'],
    ask: 'Do you sell my data?',
  },

  // ---------- Planning trips ----------
  {
    id: 'my-trips',
    title: 'My travel',
    group: 'trips',
    path: '/trips',
    where: 'Travel in the top bar (Trips tab on phones)',
    how: 'All your trips: coming up, planning, dreaming and past. Search, sort and open any of them, or start a new one.',
    keywords: ['my trips', 'find my trip', 'where are my trips', 'my travel', 'all my trips', 'past trips', 'upcoming trips', 'trip list', 'lost my trip'],
    ask: 'Where are my trips?',
  },
  {
    id: 'new-trip',
    title: 'Start a new trip',
    group: 'trips',
    path: '/trips/new',
    where: '+ New trip in the top bar (the + tab on phones)',
    how: 'Tap + New trip, say where and roughly when (or just dream for now), and add flights, stays and plans as you go. Or let ✨ AI draft the whole trip.',
    keywords: ['new trip', 'create a trip', 'make a trip', 'start a trip', 'add a trip', 'plan a trip', 'create trip'],
    ask: 'How do I start a new trip?',
  },
  {
    id: 'add-plans',
    title: 'Add flights, stays and plans',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'itinerary',
    where: 'On a trip → + Add',
    how: 'Open the trip and tap + Add: pick a flight (type the flight number and date), a stay, an activity, transport or a to-do, and it lands on the right day.',
    keywords: ['add a flight', 'add flight', 'add a hotel', 'add hotel', 'add a stay', 'add a plan', 'add an activity', 'add a restaurant', 'add to itinerary', 'add transport', 'add a train', 'add a car', 'flight number'],
    ask: 'How do I add a flight to my trip?',
  },
  {
    id: 'changing-planes',
    title: 'Changing planes (terminal help)',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'itinerary',
    where: 'On a trip → open a connecting flight → How to change terminals at …',
    how: 'Open a flight with a connection: under the layover, tap How to change terminals at … to see how to get between your two terminals, only where the airport’s own website says how, with the source link and the date we checked it. Always check the airport signs on the day.',
    keywords: ['changing planes', 'change terminals', 'connecting flight', 'connection', 'layover help', 'terminal transfer', 'security again', 'which terminal'],
    ask: 'How do I get to my connecting flight’s terminal?',
    travel: true,
  },
  {
    id: 'ideas',
    title: 'Ideas',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'ideas',
    where: 'On a trip → Ideas',
    how: 'Ideas hold things you might do, without a day. When you decide, tap Move to itinerary and pick the day. Save places from anywhere with + Add to trip.',
    keywords: ['ideas', 'idea list', 'wish list', 'maybe list', 'move to itinerary', 'save for later', 'add to trip', 'save a place to my trip'],
    ask: 'How do ideas work on a trip?',
  },
  {
    id: 'import-links',
    title: 'Ideas from a link or screenshot',
    group: 'trips',
    path: '/trips/import',
    where: 'On a trip → + Add → From a link',
    how: 'Paste a TikTok, Instagram, YouTube, blog or Google Maps list link, or add screenshots, and the places become ideas on your trip. Uses a few Travel credits.',
    keywords: ['!tiktok', 'instagram reel', 'youtube video', 'from a link', 'import a link', 'screenshot', 'google maps list', 'blog post', 'import places', 'paste a link'],
    ask: 'Can I add places from a TikTok?',
  },
  {
    id: 'email-in',
    title: 'Forward booking emails',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'settings',
    plans: EMAIL_IMPORT_PLANS_HELP,
    where: 'On a trip → Trip settings → Forward bookings to this trip',
    how: 'Each trip has its own email address: forward flight, hotel and ticket confirmations to it from the email you sign in with, and we turn them into plans for you to add. Add other emails you forward from in Settings → Account.',
    keywords: ['forward email', 'forward emails', 'forward a booking', 'booking email', 'confirmation email', 'email my booking', 'import booking', 'import my bookings', '!tripit', 'email address for my trip', 'plans@'],
    ask: 'Can I forward my booking emails?',
  },
  {
    id: 'files',
    title: 'Tickets and files',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'files',
    where: 'On a trip → Files (or attach a file on any plan)',
    how: 'Upload tickets, boarding passes and bookings to the trip or to a plan. Only people planning the trip can see them. Explorer and up can have AI read them into plans.',
    keywords: ['upload', 'upload a ticket', 'tickets', 'boarding pass', 'files', 'attach', 'attachment', 'pdf ticket', 'save my ticket', 'documents for my trip'],
    ask: 'Where do I keep my tickets?',
  },
  {
    id: 'budget',
    title: 'Trip budget',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'budget',
    where: 'On a trip → Budget',
    how: 'Add a price to any plan and Budget adds it up: the total, by category and your share. On paid plans it also splits costs and works out who owes whom.',
    keywords: ['budget', 'trip cost', 'total cost', 'how much is my trip', 'expenses', 'track spending', 'spending'],
    ask: 'How do I see my trip budget?',
  },
  {
    id: 'print',
    title: 'Print or save as PDF',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    where: 'On a trip → Trip tools → Print or save as PDF',
    how: 'Makes a printable itinerary with key details, emergency info, every day and your ticket photos. Pick what to include, then print or save it as a PDF. Comes with Traveller and up (one paid planner on the trip is enough).',
    plans: PRINT_PLANS,
    keywords: ['print', 'pdf', 'printable', 'print my itinerary', 'save as pdf', 'download my itinerary', 'paper copy'],
    ask: 'Can I print my itinerary?',
  },
  {
    id: 'calendar',
    title: 'Add a trip to your calendar',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    where: 'On a trip → Trip tools → Live calendar or Add to calendar',
    how: 'Live calendar subscribes Google, Apple or Outlook Calendar to the trip so changes show up by themselves. Add to calendar downloads a one-off file.',
    keywords: ['calendar', 'google calendar', 'apple calendar', 'outlook', 'ical', 'sync calendar', 'add to my calendar'],
    ask: 'Can I add my trip to Google Calendar?',
  },
  {
    id: 'trip-check',
    title: 'Check my trip',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    where: 'On a trip → Trip tools → Check my trip',
    how: 'Looks for nights with nowhere to stay, double-booked nights, hotels or plans booked while you are still flying, airport changes on connections, late landings, no way home, gaps between towns, clashes and overdue to-dos, and can fix them with AI. Free on every plan.',
    keywords: ['check my trip', 'trip check', 'missing nights', 'clashes', 'gaps in my trip', 'anything missing'],
    ask: 'Can it check my trip for gaps?',
  },
  {
    id: 'trip-check-alerts',
    title: 'Trip check alerts',
    group: 'alerts',
    path: '/settings/notifications',
    where: 'Your 🔔 and email (switch them in Settings → Notifications → Trip activity)',
    how: 'On Explorer and up we check your trips that start in the next 45 days every day, and tell you once about each new problem: a night with no stay, no way between two towns, plans that clash.',
    keywords: ['trip check alerts', 'remind me about missing nights', 'tell me if something is missing', 'trip alerts', 'missing hotel alert'],
    plans: TRIP_CHECK_ALERT_PLANS,
    ask: 'Will it tell me if my trip is missing a hotel night?',
  },
  {
    id: 'packing',
    title: 'Packing list',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    where: 'On a trip → Trip tools → Packing list',
    how: 'A shared list for the group and one for each person, with suggestions for where and when you’re going.',
    keywords: ['packing list', 'packing', 'what to pack', 'checklist'],
    ask: 'Is there a packing list?',
  },
  {
    id: 'todos',
    title: 'To-dos',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    where: 'On a trip → + Add → To do',
    how: 'Add to-dos with a due date and a person, and mark plans To book. Open ones show in the To do card on the trip.',
    keywords: ['to do', 'to-do', 'todo', 'tasks', 'reminder to book', 'to book', 'assign'],
    ask: 'Can I add to-dos to a trip?',
  },
  {
    id: 'duplicate',
    title: 'Duplicate a trip',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    where: 'On a trip → Trip tools → Duplicate trip',
    how: 'Makes a private copy you can change, like a template for a trip you do every year. To copy someone else’s public trip, use + on its card or Copy trip.',
    keywords: ['duplicate', 'copy a trip', 'copy trip', 'template', 'reuse a trip', 'clone'],
    ask: 'How do I copy a trip?',
  },
  {
    id: 'take-plan',
    title: 'Take one plan from someone else’s trip',
    group: 'trips',
    path: '/world/trips',
    where: 'On someone else’s trip → the + on any plan or idea (or Add to my trip on an opened plan); the bookmark beside it saves the place. Also beside each plan in a trip’s quick look',
    how: 'Pick one of your trips and it goes into its Ideas, then Pick a day puts it on your itinerary (Undo if you change your mind). Only the plan comes over: the place, its kind, address and how long it takes. Their prices, tickets, confirmation numbers, notes, tips and who’s going stay with them. The bookmark saves a real place (hotel, sight, restaurant) to My travel → Saved instead.',
    keywords: ['one plan', 'single plan', 'one item', 'copy one plan', 'copy a plan', 'take a plan', 'add their plan', 'someone else’s trip', 'other people’s trips', 'steal an idea', 'just one thing', 'save a place from a trip'],
    ask: 'Can I add just one thing from someone else’s trip?',
  },
  {
    id: 'archive',
    title: 'Archive or delete a trip',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'settings',
    where: 'On a trip → Trip settings',
    how: 'In Trip settings, Archive locks a trip away: it is kept, but nobody (you or anyone on it) can open or change it, and it stops counting toward your trip limit, profile numbers and badges. Bring it back from My travel → Archived with Unarchive (you need room under your trip limit). Delete trip removes it for good.',
    keywords: ['archive', 'delete a trip', 'delete my trip', 'remove a trip', 'hide a trip', 'unarchive'],
    ask: 'How do I delete a trip?',
  },
  {
    id: 'trip-settings',
    title: 'Trip name, dates and cover',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'settings',
    where: 'On a trip → Trip settings',
    how: 'Rename the trip, change its dates (or Match itinerary), its stage, cover photo, default view and who can see it.',
    keywords: ['rename', 'trip name', 'change dates', 'trip dates', 'cover photo of my trip', 'trip photo', 'change the cover', 'trip settings', 'default view'],
    ask: 'How do I change my trip dates?',
  },
  {
    id: 'recap',
    title: 'Trip recap',
    group: 'trips',
    path: '/trips',
    onTrip: true,
    tripTab: 'recap',
    where: 'On a finished trip → Recap',
    how: 'After a trip ends it gets a Recap tab: a photo reel and journal you can share.',
    keywords: ['recap', 'trip recap', 'journal', 'memories', 'after my trip'],
    ask: 'What is a trip recap?',
  },
  {
    id: 'saved',
    title: 'Saved places and things',
    group: 'trips',
    path: '/saved',
    where: 'Travel → Saved',
    how: 'Everything you ♥ saved: places, hotels, lists, guides, trips and cities. Search, filter by kind or city, and add any of it to a trip.',
    keywords: ['saved', 'my saves', 'hearts', 'favourites', 'favorites', 'liked', 'bookmarks', 'where did i save', 'saved places'],
    ask: 'Where are the places I saved?',
  },

  // ---------- Travelling together ----------
  {
    id: 'share-trip',
    title: 'Share a trip',
    group: 'together',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    where: 'On a trip → Share (on the cover) or Trip tools → Share trip',
    how: 'Share lets you pick who can see the trip (Private, Link only or Public on Explore), copy its link and invite people. Trip tools → Share as image or video makes route videos and story cards.',
    keywords: ['share my trip', 'share a trip', 'share trip', 'send my itinerary', 'share link', 'share with family', 'show my trip', 'public trip', 'trip link', 'share on instagram', 'story'],
    ask: 'How do I share a trip?',
  },
  {
    id: 'invite',
    title: 'Invite people to a trip',
    group: 'together',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    plans: PAID,
    where: 'On a trip → Share → Invite link',
    how: 'Share the trip’s invite link or email the invite, and pick each person’s role: Viewer, Contributor or Planner. Joining is free on every plan; one paid planner on the trip is enough for the group.',
    keywords: ['invite', 'invite friends', 'invite people', 'add people to my trip', 'add someone', 'add my partner', 'add my wife', 'add my husband', 'travel buddy', 'group trip', 'collaborate', 'plan together', 'roles', 'viewer', 'contributor'],
    ask: 'How do I invite friends to my trip?',
  },
  {
    id: 'split',
    title: 'Split costs and settle up',
    group: 'together',
    path: '/trips',
    onTrip: true,
    tripTab: 'budget',
    plans: PAID,
    where: 'On a trip → Budget → Who paid / Settle up',
    how: 'Mark who paid for each plan and who it’s for, and Settle up shows who owes whom. Add your Venmo or PayPal link in Settings → Account so friends can pay in a tap.',
    keywords: ['split', 'split costs', 'split the bill', 'who owes', 'settle up', '!splitwise', '!venmo', 'paypal', 'pay back', 'share costs', 'payment links'],
    ask: 'Can we split costs on a trip?',
  },
  {
    id: 'polls',
    title: 'Group polls',
    group: 'together',
    path: '/trips',
    onTrip: true,
    plans: PAID,
    where: 'On a trip, open a plan → Add an option',
    how: 'Put options side by side (hotels, restaurants, tours), everyone votes and a planner picks. Anyone on the trip can vote.',
    keywords: ['poll', 'polls', 'vote', 'voting', 'options', 'let the group decide', 'compare hotels with friends'],
    ask: 'Can my group vote on hotels?',
  },
  {
    id: 'dates',
    title: 'When can everyone go?',
    group: 'together',
    path: '/trips',
    onTrip: true,
    tripTab: 'tools',
    where: 'On a trip → Trip tools → When can everyone go?',
    how: 'Everyone marks the days they’re free and the best dates light up.',
    keywords: ['find a date', 'dates that work', 'when can everyone', 'availability', 'doodle', 'pick dates together'],
    ask: 'How do we pick dates that work for everyone?',
  },
  {
    id: 'chat',
    title: 'Trip chat',
    group: 'together',
    path: '/trips',
    onTrip: true,
    tripTab: 'chat',
    where: 'On a trip → Chat',
    how: 'Talk about the trip with everyone on it, @mention people and reply in threads. 👍/👎 and comments also work on each plan.',
    keywords: ['chat', 'message', 'messages', 'comment', 'comments', 'group chat', 'mention'],
    ask: 'Is there a group chat on trips?',
  },
  {
    id: 'family',
    title: 'Family members',
    group: 'together',
    path: '/settings/travel',
    where: 'Settings → Travel info → Your family',
    how: 'Add kids, grown-ups and pets once, then add them to any trip in one tap. They don’t need an account.',
    keywords: ['family', 'kids', 'children', 'my kids', 'pets', 'dog', 'add my child', 'family members', 'dependents'],
    ask: 'Can I add my kids to trips?',
  },

  // ---------- AI ----------
  {
    id: 'ask-ai',
    title: 'Ask AI',
    group: 'ai',
    path: '/ask',
    where: 'The ✨ bubble on every page, or ✨ AI in the top bar',
    how: 'Ask any travel question and get answers with real trips, places, flights and hotels from getmethere. It can also start a trip: “plan a week in Portugal in May” gives a Plan this trip button (the AI planner drafts it), and “start a trip called Euro summer” makes an empty trip and opens it. Questions about using the app are free.',
    keywords: ['ask ai', 'ai chat', 'chatbot', 'assistant', 'ask a question', 'ai bubble', 'start a trip with ai', 'create trip from chat'],
    ask: 'What can Ask AI do?',
  },
  {
    id: 'voice',
    title: 'Ask by voice',
    group: 'ai',
    path: '/ask',
    where: 'The 🎙 mic beside any Ask AI or AI planner box',
    how: 'Tap the mic, talk (pauses are fine), then tap the red stop button: your words are written out in the box to check before sending. Every plan gets free voice questions each month, then each uses a few Travel credits; after that the mic uses your browser’s own dictation.',
    keywords: ['voice', 'microphone', 'mic', 'speak', 'talk', 'dictation', 'dictate', 'speech to text', 'voice input', 'mic not working'],
    ask: 'Can I ask by voice?',
  },
  {
    id: 'ai-planner',
    travel: true,
    title: 'AI trip planner',
    group: 'ai',
    path: '/trips/ai',
    where: '✨ AI → Plan a trip',
    how: 'Describe the trip (where, how long, who’s going, what you like) and AI drafts every day with real places and flights. Change it by chat, then save it as your trip.',
    keywords: ['ai planner', 'ai trip', 'plan my trip for me', 'build an itinerary', 'generate itinerary', 'make me an itinerary', 'draft a trip', 'ai itinerary'],
    ask: 'Can AI plan a trip for me?',
  },
  {
    id: 'trip-assistant',
    title: 'Trip assistant',
    group: 'ai',
    path: '/trips',
    onTrip: true,
    where: 'On a trip → the ✨ bubble (it becomes that trip’s assistant)',
    how: 'Planners only. Ask about the trip, or tell it what to change: “add a flight from SAN to JFK on Mar 3” (or give the flight number), “change our hotel on night 2 to the Ace”, “dinner at Bestia on day 3”, “Jess isn’t doing the hike”, “remind Sam to book the ferry”, “push the trip back 2 days”, “rename the trip”, or “let everyone vote between these hotels” (polls need a paid planner on the trip). Direct instructions are made straight away with Undo all; ideas and advice come as cards you add or apply yourself. Flight lookups and live fares use the monthly allowance, then Travel credits.',
    keywords: ['trip assistant', 'change my trip with ai', 'ai edit', 'ai change', 'ai add flight', 'swap hotel', 'ai to do', 'shift trip dates'],
    ask: 'Can AI change my trip?',
  },
  {
    id: 'credits',
    title: 'Travel credits',
    group: 'ai',
    path: '/credits',
    where: 'Account menu → ✨ Travel credits',
    how: 'AI features and some live lookups use Travel credits. New accounts get a one-time starter amount to try the AI, and paid plans get credits every month; anyone, Free included, can top up with a pack.',
    keywords: ['travel credits', 'credits', 'ai credits', 'out of credits', 'buy credits', 'top up', 'credit pack', 'how many credits', 'credits left'],
    ask: 'How do Travel credits work?',
  },

  // ---------- Points, wallet and documents ----------
  {
    id: 'documents',
    title: 'Travel documents',
    group: 'points',
    path: '/settings/travel',
    plans: DOCS_PLANS,
    where: 'Settings → Travel info → Travel documents',
    how: 'Save passport details and expiry, Known Traveler Number (PreCheck/Global Entry), Redress number, seat and meal choices and loyalty member numbers. Text only, encrypted and private to you; we warn you when a passport runs short for a trip.',
    keywords: ['known traveller number', 'known traveler number', '!ktn', 'passport info', 'passport information', '!redress', 'passport number', 'passport expiry', 'passport details', 'save my passport', 'global entry number', 'precheck number', 'nexus number', 'member number', 'frequent flyer number', 'loyalty number', 'travel documents', 'seat preference', 'meal preference'],
    ask: 'Can I save my Known Traveler Number?',
  },
  {
    id: 'nationality',
    title: 'Nationality and driving licence',
    group: 'points',
    path: '/settings/travel',
    where: 'Settings → Travel info → About you, privately',
    how: 'Add your nationality, where your driving licence is from and the languages you speak. It stays private and makes visa, entry and driving advice fit you.',
    keywords: ['nationality', 'citizenship', 'my passport country', 'driving licence', 'driver license', 'languages i speak', 'visa for me'],
    ask: 'Where do I set my nationality?',
  },
  {
    id: 'wallet',
    title: 'Wallet: cards, points and status',
    group: 'points',
    path: '/settings/wallet',
    where: 'Settings → Wallet',
    how: 'Add your travel credit cards, airline and hotel programs, points balances, elite status and lounge memberships. The app then shows which card to use, lounges you can get into and what your points can book.',
    keywords: ['wallet', 'my cards', 'credit cards', 'add a card', 'points balance', 'miles balance', 'elite status', 'loyalty programs', 'lounge membership', 'priority pass', 'my points'],
    ask: 'Where do I add my credit cards and points?',
  },
  {
    id: 'statements',
    title: 'Wallet balances from statements',
    group: 'points',
    path: '/settings/wallet',
    plans: STATEMENT_PLANS,
    where: 'Settings → Wallet → ✉️ Update balances by email',
    how: 'Set up a mail filter once to forward loyalty statements, and your points and status update themselves. A few Travel credits per statement.',
    keywords: ['update balances automatically', 'statement', 'statements', 'awardwallet', 'auto update points', 'sync points', 'balances automatically'],
    ask: 'Can my points balances update automatically?',
  },
  {
    id: 'points-tools',
    travel: true,
    title: 'Points deals and calculators',
    group: 'points',
    path: '/flights/points',
    plans: POINTS_PLANS,
    where: 'Flights → Points, Hotels → Points and Rewards → Tools',
    how: 'Award flight and hotel deals with their value per point, plus calculators for points value and transfers. Rewards guides and how-tos are free for everyone.',
    keywords: ['points deals', 'award flights', 'award seats', 'points calculator', 'transfer calculator', 'cents per point', 'book with points', 'use my miles', 'redeem points'],
    ask: 'Where can I find award flights?',
  },
  {
    id: 'rewards',
    travel: true,
    title: 'Rewards guides',
    group: 'points',
    path: '/rewards',
    where: 'Rewards in the top bar',
    how: 'Guides to airline, hotel and card programs, transfer partners, sweet spots, transfer bonuses and card offers, with how-tos for beginners.',
    keywords: ['rewards', 'loyalty guide', 'transfer partners', 'transfer bonus', 'sweet spots', 'credit card offers', 'card guide', 'which card'],
    ask: 'Where are the points guides?',
  },

  // ---------- Alerts ----------
  {
    id: 'fare-alerts',
    title: 'Fare alerts',
    group: 'alerts',
    path: '/alerts',
    where: 'Travel → Alerts → Manage alerts',
    how: `Watch a route or region with your own price cap and cheap fares land in your 🔔 and by email. Free gets ${DEAL_ALERT_LIMIT.free}, Traveller ${DEAL_ALERT_LIMIT.traveller}, Explorer ${DEAL_ALERT_LIMIT.explorer}, Jetsetter ${DEAL_ALERT_LIMIT.jetsetter}.`,
    keywords: ['fare alert', 'fare alerts', 'price alert', 'flight alert', 'flight price alert', 'cheap flight alert', 'watch a route', 'deal alert', 'notify me when'],
    ask: 'How do I set a fare alert?',
  },
  {
    id: 'flight-day',
    title: 'Travel-day flight alerts',
    group: 'alerts',
    path: '/alerts',
    where: 'Travel → Alerts → Manage alerts → Flight day',
    how: 'Check-in and leave-now reminders for flights on your trips on every plan. Live gate, delay and landing updates come with Explorer and up. Family can follow your flights by email.',
    keywords: ['flight status', 'gate change', 'delay alert', 'flight delayed', 'check-in reminder', 'flight tracking', 'track my flight', 'family follow my flight'],
    ask: 'Will it tell me if my flight is delayed?',
  },
  {
    id: 'price-watch',
    title: 'Price watch',
    group: 'alerts',
    path: '/alerts',
    where: 'Travel → Alerts → Manage alerts → Price watch',
    how: 'Booked flights and stays you can still cancel for free are checked every day; if the price drops it lands in your 🔔. Comes with Explorer and up.',
    plans: POINTS_PLANS,
    keywords: ['price watch', 'price drop', 'rebook cheaper', 'price went down'],
    ask: 'Can it tell me if my hotel price drops?',
  },
  {
    id: 'points-watch',
    title: 'Transfer bonus, card offer and points expiry alerts',
    group: 'alerts',
    path: '/wallet',
    where: 'Your 🔔 and email, from your Wallet (switch them in Settings → Notifications → Points and miles)',
    how: 'On Jetsetter we tell you when a bank adds a transfer bonus for the points your cards earn, when the sign-up bonus on a card you don’t have goes up, and 90 and 30 days before points in your Wallet expire (add the expiry month to a balance).',
    keywords: ['transfer bonus alert', 'card offer alert', 'points expiring', 'miles expire', 'expiry reminder', 'sign-up bonus alert', 'points watch'],
    plans: POINTS_WATCH_PLANS,
    ask: 'Can you tell me when there’s a transfer bonus?',
  },
  {
    id: 'bell',
    title: 'Alerts feed (🔔)',
    group: 'alerts',
    path: '/notifications',
    where: 'The 🔔 in the top bar (Alerts tab on phones)',
    how: 'Everything the 🔔 told you, newest first: fare deals, flight updates, trip invites and replies. A fare alert shows its cheapest 3; tap it (or See all N fares) for every fare it found, with filters, Edit alert and Open in Deals. Mark all read there.',
    keywords: ['bell', 'alerts feed', 'my notifications', 'where are my alerts', 'inbox', 'all fares from an alert', 'alert results', 'see all fares'],
    ask: 'Where do I see my alerts?',
  },

  // ---------- Flights and hotels ----------
  {
    id: 'flight-search',
    travel: true,
    title: 'Flight search',
    group: 'flights',
    path: '/flights/search',
    where: 'Flights → Search',
    how: 'Search every flight on a route by date and add the one you pick straight to a trip. Flight deals from your home airport are on Flights → Deals.',
    keywords: ['search flights', 'flight search', 'find flights', 'book a flight', 'cheap flights', 'flight deals', 'book flights'],
    ask: 'How do I search for flights?',
  },
  {
    id: 'airport-rides',
    travel: true,
    title: 'Airport transfers, luggage storage and rental cars',
    group: 'flights',
    path: '/airports',
    where: 'An airport’s page → Getting into town and Car rentals; city pages and guides; the trip page after a flight lands',
    how: 'Book a ride from the airport ahead (Welcome Pickups, Kiwitaxi or GetTransfer), find luggage storage in the city (Radical Storage) and compare rental cars (EconomyBookings, Localrent, GetRentacar, Auto Europe, QEEQ). City pages also link Go City passes and KKday tours. These are partner links: we earn a small commission at no extra cost.',
    keywords: ['airport transfer', 'airport pickup', 'airport taxi', 'private driver', 'ride from airport', 'luggage storage', 'leave my bags', 'bag storage', 'rental car', 'car hire', 'city pass', 'go city', 'kkday', 'tours'],
    ask: 'Can I book a ride from the airport?',
  },
  {
    id: 'hotel-search',
    travel: true,
    title: 'Hotel search',
    group: 'flights',
    path: '/hotels/search',
    where: 'Hotels → Search',
    how: 'Live hotel prices for your dates, or browse the hotels travellers saved on Hotels → Browse. Add one to a trip in a tap.',
    keywords: ['search hotels', 'hotel search', 'find a hotel', 'book a hotel', 'hotel prices', 'book hotels', 'where to stay'],
    ask: 'How do I find a hotel?',
  },
  {
    id: 'lounges',
    travel: true,
    title: 'Lounges',
    group: 'flights',
    path: '/flights/lounges',
    where: 'Flights → Lounges',
    how: 'Find lounges by airport and see which ones your cards and status get you into (add them in Settings → Wallet).',
    keywords: ['lounge', 'lounges', 'airport lounge', 'lounge access', 'which lounge'],
    ask: 'Which lounges can I use?',
  },
  {
    id: 'booking',
    title: 'Booking',
    group: 'flights',
    path: '/flights/search',
    where: 'See prices / Book buttons on flights, hotels and tours',
    how: 'We don’t sell tickets ourselves: Book and See prices open the airline, hotel site or booking partner. Then forward the confirmation or add it to your trip.',
    keywords: ['can i book', 'book through you', 'book on getmethere', 'do you sell', 'booking fee', 'cancel my booking', 'refund my booking', 'change my booking'],
    ask: 'Can I book through getmethere?',
  },

  // ---------- Exploring ----------
  {
    id: 'explore',
    travel: true,
    title: 'Explore',
    group: 'explore',
    path: '/world',
    where: 'Explore in the top bar (Browse on phones)',
    how: 'Countries, cities, lists, sample days, events and real trips other travellers shared. Save anything with ♥ or + Add to trip.',
    keywords: ['explore', 'browse', 'inspiration', 'other people’s trips', 'other peoples trips', 'shared trips', 'city guides', 'find places', 'discover'],
    ask: 'Where can I see other people’s trips?',
  },
  {
    id: 'quick-looks',
    title: 'Quick looks (peek without leaving the page)',
    group: 'explore',
    path: '/world/trips',
    where: 'Tap a trip, list, sample day, route, city, place, experience, event or lounge card on Explore, a city page, Hotels → Browse or Flights → Lounges',
    how: 'It opens in a panel (a sheet on phones) instead of its page. ← → step through the other cards, the expand button makes it bigger and View details opens the full page. Inside it, tap any place or city (a trip’s stops, a list’s places, a route’s cities) to look at it right there, then the back arrow returns you. Each row has Save and + to add it to one of your trips.',
    keywords: ['quick look', 'peek', 'preview', 'side panel', 'fly out', 'flyout', 'back arrow', 'without leaving'],
    ask: 'Can I look at a place in a trip without leaving it?',
  },
  {
    id: 'routes',
    travel: true,
    title: 'Popular routes',
    group: 'explore',
    path: '/world/routes',
    where: 'Explore → Routes, or Top routes on a city or country page',
    how: 'City-to-city routes travellers took (Rome → Florence → Venice), with nights in each city, how they got between them and the best months. Filter by From, To, Stops, Travel, Length and Month. Save a route (Saved → Routes), tap + to keep it with a trip (trip page → Resources → Routes, where you can lay it out on the itinerary or add its stops as ideas), tap a route for a quick look, or open one and tap Plan this route to make it yours.',
    keywords: ['routes', 'route', 'itinerary route', 'which cities', 'multi city', 'multi-city', 'city hopping', 'road trip route', 'how many nights in each city'],
    ask: 'Which cities do people visit together?',
  },
  {
    id: 'route-builder',
    travel: true,
    title: 'Route builder',
    group: 'trips',
    path: '/routes/build',
    where: '+ → New trip → Build a route, or ✨ AI → Build a route',
    how: 'Pick your cities in order, set nights in each and see the travel time between them, with suggestions from real trips. Create trip makes a trip with a stay for each city, ready to fill in. ✨ AI can sketch the route from a sentence, then keep chatting to change it (your brief and the chat stay on the page; uses Travel credits). Flights in from home and home again show at the start and end (✕ to remove, or + Flight from your home airport) and become travel plans in the trip. Route details (from, month, days, getting around incl. avoid, pace, start/end or loop) are firm rules for the AI, set from the prompt box or the chat. Below the box: your saved routes, popular routes, example ideas and tips.',
    keywords: ['route builder', 'build a route', 'plan a route', 'pick cities', 'nights per city', 'multi city trip', 'split my trip', 'order of cities'],
    ask: 'Can I plan which cities to visit first?',
  },
  {
    id: 'questions',
    title: 'Ask travellers (questions and answers)',
    group: 'explore',
    path: '/world/questions',
    where: 'Ask travellers on any city, neighbourhood or place page, or Explore → Questions',
    how: 'Anyone can read. Asking and answering is for verified members (Traveller plan and up), which keeps it bot-free; on Free you can answer questions about your home city and cities you have a past trip to. Explore → Questions → Show → For you lists questions where you live, have been or are going (it opens on your home city); Asked by you / Answered by you (also Account menu → Your questions) list your own; Answers filters answered or unanswered. Up to 3 questions and 15 answers a day, 30 and 100 a month. Posts are checked before they go up, links and contact details aren’t allowed, and you get a 🔔 when someone answers.',
    plans: PAID,
    keywords: ['ask travellers', 'questions', 'q&a', 'ask a question', 'answer a question', 'forum', 'ask locals', 'traveller questions', 'report an answer'],
    ask: 'How do I ask other travellers a question?',
  },
  {
    id: 'lists',
    title: 'Make a list or guide',
    group: 'explore',
    path: '/world/lists',
    where: 'Explore → Lists → ＋ Make a list, your profile → Your lists, a city page → Make a list, or a place page → + Add to a list',
    how: 'Lists are your own guides: best tacos in a city, or a mix of cities, countries and places ("My favourite cities"). Give it a title, search to add cities, countries or places, reorder them, add a note to each, tap Change photo under a place to pick another of its photos or upload your own, Change cover to pick the big photo at the top, then Create list (✎ Edit list changes it later). Make it public to share, or keep it private.',
    keywords: ['make a list', 'create a list', 'my lists', 'my guide', 'write a guide', 'top 10 list', 'favourite cities', 'new list', 'list photo', 'change list photo', 'upload photo to list', 'list cover'],
    ask: 'Can I make my own list of places?',
  },
  {
    id: 'resources',
    travel: true,
    title: 'Travel tools and how-tos',
    group: 'explore',
    path: '/resources',
    where: 'Resources in the top bar',
    how: 'Checked how-tos (insurance, visas, delays, tipping…), airline comparisons, travel news and tools: currency converter, time zones, plugs, visas, weather, jet lag and more.',
    keywords: ['tools', 'currency converter', 'time zone', 'world clock', 'plug adapter', 'visa checker', 'jet lag', 'how-tos', 'travel news', 'resources'],
    ask: 'Is there a currency converter?',
  },
  {
    id: 'gear-guides',
    travel: true,
    title: 'Travel gear guides',
    group: 'explore',
    path: '/resources/gear',
    where: 'Resources → Gear',
    how: 'Buying guides for travel adapters, power banks for flying, carry-on bags, luggage trackers, a long-haul sleep kit and packing cubes. Each pick has an independent review and a Check price on Amazon link (we earn a small commission, at no extra cost).',
    keywords: ['gear', 'travel gear', 'packing list', 'best adapter', 'power bank', 'carry-on bag', 'luggage tracker', 'airtag', 'packing cubes', 'neck pillow', 'what to buy'],
    ask: 'What travel adapter should I buy?',
  },

  // ---------- Planners and businesses ----------
  {
    id: 'pro',
    title: 'For travel planners',
    group: 'pros',
    path: '/pro',
    where: 'Footer → For travel planners',
    how: 'The Professional plan ($199 a year) adds private client links with feedback, your branding on links and PDFs, a listing in Find a travel planner and up to 1,000 trips.',
    keywords: ['travel agent', 'travel planner', 'planner plan', 'professional plan', 'clients', 'plan for clients', 'my business plan', 'branding'],
    ask: 'Do you have a plan for travel agents?',
  },
  {
    id: 'find-planner',
    travel: true,
    title: 'Find a travel planner',
    group: 'pros',
    path: '/planners',
    where: 'Find a travel planner',
    how: 'Browse travel planners on getmethere and send one a trip request.',
    keywords: ['find a travel planner', 'hire a planner', 'hire a travel agent', 'someone to plan my trip'],
    ask: 'Can someone plan my trip for me?',
  },
  {
    id: 'business',
    title: 'Claim a business',
    group: 'pros',
    path: '/business/claim',
    where: 'Your business’s place page → Claim this page for free',
    how: 'Claim your hotel, restaurant or tour’s page for free to fix its details, photos and hours. A paid business plan adds booking links, stats and featured spots. Rankings and votes are never for sale.',
    keywords: ['claim my business', 'my hotel', 'my restaurant', 'business owner', 'list my business', 'business page', 'advertise', 'featured listing'],
    ask: 'How do I claim my business?',
  },
];

/** Help lines for the Professional plan and the planner directory: left out while it's hidden (PRO_VISIBLE). */
const PRO_HELP = new Set(['pro', 'find-planner']);

export const APP_HELP: AppHelp[] = PRO_VISIBLE ? [...ALL_HELP] : ALL_HELP.filter((h) => !PRO_HELP.has(h.id));

let proHelpOn = PRO_VISIBLE;
/**
 * Brings the Professional lines in or out when Admin → Status → Switches changes pro_visible (the code
 * default is PRO_VISIBLE). Edits APP_HELP in place so every reader sees the same list. Cheap when unchanged.
 */
export function syncProHelp(on: boolean) {
  if (on === proHelpOn) return;
  proHelpOn = on;
  APP_HELP.splice(0, APP_HELP.length, ...(on ? ALL_HELP : ALL_HELP.filter((h) => !PRO_HELP.has(h.id))));
}

// ---------- Plans ----------

const planOf = (id: PlanId): Plan => PLANS.find((p) => p.id === id) ?? PLANS[0];
/** "Traveller ($19 a year) and up". */
export function planGateLabel(plans: PlanId[] | undefined): string | null {
  if (!plans?.length || plans.includes('free')) return null;
  const order: PlanId[] = ['traveller', 'explorer', 'jetsetter', 'planner'];
  const first = order.find((p) => plans.includes(p));
  if (!first) return null;
  const p = planOf(first);
  return first === 'planner' ? `the ${p.name} plan ($${p.pricePerYear} a year)` : `${p.name} ($${p.pricePerYear} a year) and up`;
}
/** A line about the plan it needs, for this person: "" when their plan already has it. */
export function planLine(h: AppHelp, plan: string | null | undefined): string {
  const gate = planGateLabel(h.plans);
  if (!gate) return '';
  if (plan && h.plans?.includes(plan as PlanId)) return `Your ${planOf(plan as PlanId).name} plan includes it.`;
  const on = plan ? planOf(plan as PlanId).name : 'Free';
  return `It comes with ${gate}; you’re on ${on}. Compare plans on the Pricing page.`;
}

// ---------- Matching questions ----------

const fold = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9@]+/g, ' ')
    .trim();

/** Small words that never count as a match on their own. */
const STOP = new Set('a an the my i me to do can how where what is are of on in for and or it its this that with from you your we our get see find use'.split(' '));

/** Little words dropped from questions and phrases alike, so "change the currency" matches "change currency". */
const FILLER = /\b(my|the|a|an|our|your|this|that|some)\b/g;
const phrase = (t: string) => fold(t).replace(FILLER, ' ').replace(/\s+/g, ' ').trim();

/**
 * A score for each help line: whole keyword phrases (longer = more), plus title words. A keyword starting with
 * "!" is one word that only ever means this ("ktn", "venmo") and counts as much as a phrase.
 */
export function matchAppHelp(question: string, max = 3): { help: AppHelp; score: number }[] {
  const q = ` ${phrase(question)} `;
  const words = new Set(q.trim().split(' ').filter((w) => w.length > 2 && !STOP.has(w)));
  const out: { help: AppHelp; score: number }[] = [];
  for (const help of APP_HELP) {
    let score = 0;
    for (const k of help.keywords) {
      const f = phrase(k.replace(/^!/, ''));
      if (f && q.includes(` ${f} `)) score += k.startsWith('!') ? 4 : f.includes(' ') ? 2 + f.split(' ').length : 2;
    }
    const titleWords = fold(help.title).split(' ').filter((w) => w.length > 2 && !STOP.has(w));
    for (const w of titleWords) if (words.has(w)) score += 1;
    if (score > 0) out.push({ help, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max);
}

/**
 * Is this a question about using getmethere itself ("where's my profile", "can I save my KTN", "how do I share
 * a trip"), rather than about travel? Used for free, instant answers, so it errs on the side of no.
 */
const ABOUT_APP = /\b((what|which) plan|getmethere|get me there|the app|this app|this site|the site|this website|my account|on here|in here)\b/;
const HOW_WHERE = /^(how (do|can|would|should) (i|we|you)|how to|where (do|can|is|are|s|would) |wheres |can i|can we|could i|is there (a|an|any) |is it possible|do you (have|support|let|offer)|does (it|the app|getmethere) (have|let|support|do)|i (cant|cannot|can t) find|help me find|where did|how come|why cant i|what (plan|page|tab|button)|which (plan|page|tab|button|setting))/;
/** Travel-y words that mean it's a travel question even when it reads "can I…" ("can I bring a power bank"). */
const TRAVEL_ONLY = /\b(bring|carry|fly with|take on (a|the) plane|visa for|need a visa|drink the water|tip in|weather in|best time|things to do|where should i go|cheapest|is it safe|do i need (a|to|vaccin))\b/;

export function isAppQuestion(question: string): boolean {
  const q = fold(question);
  if (!q || q.length > 200) return false;
  if (ABOUT_APP.test(q)) return true;
  return HOW_WHERE.test(q) && !TRAVEL_ONLY.test(q);
}
const namesApp = (question: string) => ABOUT_APP.test(fold(question));

/** The best help line when the question is clearly about the app and matches it well. */
export function appHelpFor(question: string): { help: AppHelp; score: number }[] {
  if (!isAppQuestion(question)) return [];
  const app = namesApp(question);
  const found = matchAppHelp(question, 3).filter((f) => app || !f.help.travel);
  if (!found.length || found[0].score < 3) return [];
  // Close seconds come along as extra cards ("invite" also shows "share a trip").
  return found.filter((f, i) => i === 0 || f.score >= Math.max(3, found[0].score * 0.6));
}

/** The help line as text for the model (app_help tool, <app_help> note). */
export function appHelpText(h: AppHelp, plan?: string | null): string {
  const gate = planGateLabel(h.plans);
  return [`${h.title}. Where: ${h.where}.`, h.how, gate ? `Plans: ${gate}.${plan ? ` ${planLine(h, plan)}` : ''}` : 'Plans: every plan.'].join(' ');
}

/** Popular questions on the Help centre home. */
export const POPULAR_HELP = ['profile', 'share-trip', 'invite', 'documents', 'new-trip', 'add-plans', 'email-in', 'plan', 'credits', 'delete-account', 'fare-alerts', 'print'];
