import { useEffect } from 'react';
import { router, usePathname, type Href } from 'expo-router';

/**
 * Where the visitor has been inside the app, so a detail page can offer "← Trip to Lisbon" or "← Search"
 * rather than always going to its parent. It lives only in memory: a fresh load or a direct link has no
 * trail, and the page falls back to its logical parent (the city, All cities, ...).
 */
const stack: string[] = [];
const titles = new Map<string, string>();

/** Called by the root layout on every route change. Going back pops the trail; anything else pushes. */
/** One-off form pages: once you've moved on from them, "back" skips them (a new trip's back link isn't "New trip"). */
const PASS_THROUGH = new Set(['/trips/new', '/sign-in', '/reset-password', '/welcome']);

export function recordPath(path: string) {
  if (stack[stack.length - 1] === path) return;
  if (stack.length > 1 && stack[stack.length - 2] === path) stack.pop();
  else {
    if (PASS_THROUGH.has(stack[stack.length - 1] ?? '')) stack.pop();
    if (stack[stack.length - 1] !== path) stack.push(path);
  }
  if (stack.length > 40) stack.shift();
}

/** Pages with a real name (a trip, a city) tell the trail what to call themselves. */
export function usePageTitle(title: string | undefined) {
  const path = usePathname();
  useEffect(() => {
    if (title) titles.set(path, title);
  }, [path, title]);
}

const STATIC: Record<string, string> = {
  '/': 'Home',
  '/home': 'Home',
  '/discover': 'Discover',
  '/world/lists': 'Lists',
  '/world/days': 'Sample days',
  '/world': 'Explore',
  '/world/trips': 'Trips',
  '/world/countries': 'Countries',
  '/world/cities': 'Cities',
  '/world/events': 'Events',
  '/cities': 'Cities',
  '/cities/all': 'All cities',
  '/discover/trips': 'Trips',
  '/saved': 'Saved',
  '/trips': 'My travel',
  '/flights': 'Flights',
  '/hotels': 'Hotels',
  '/flights/deals': 'Flight deals',
  '/hotels/browse': 'Hotels we like',
  '/lounges': 'Lounges',
  '/flights/lounges': 'Flights lounges',
  '/people': 'People',
  '/friends': 'People',
  '/airports': 'Airports',
  '/airlines': 'Airlines',
  '/hotel-brands': 'Hotel brands',
  '/rewards': 'Rewards',
  '/rewards/airlines': 'Airline rewards',
  '/rewards/hotels': 'Hotel rewards',
  '/rewards/cards': 'Credit cards',
  '/rewards/learn': 'Points how-tos',
  '/how-to': 'How-tos',
  '/resources': 'Resources',
  '/resources/how-tos': 'How-tos',
  '/resources/compare': 'Compare',
  '/resources/news': 'Travel news',
  '/resources/where-to-go': 'Where to go',
  '/resources/planes': 'Planes',
  '/resources/tools': 'Tools',
  '/resources/countries': 'Countries',
  '/news': 'Travel news',
  '/rewards/transfers': 'Transfer partners',
  '/rewards/bonuses': 'Transfer bonuses',
  '/rewards/sweet-spots': 'Sweet spots',
  '/settings': 'Settings',
  '/settings/profile': 'Settings',
  '/settings/customize': 'Customize profile',
  '/settings/travel': 'Travel info',
  '/settings/wallet': 'Wallet',
  '/settings/notifications': 'Notifications',
  '/alerts': 'Your alerts',
  '/settings/preferences': 'Preferences',
  '/settings/account': 'Account settings',
  '/account': 'Account',
  '/support': 'Help & support',
  '/support/contact': 'Contact support',
  '/flights/search': 'Flight search',
  '/flights/points': 'Flights on points',
  '/flights/airports': 'Airports',
  '/flights/airlines': 'Airlines',
  '/hotels/search': 'Hotel search',
  '/hotels/points': 'Hotels on points',
  '/hotels/brands': 'Hotel brands',
  '/rewards/tools': 'Points tools',
  '/rewards/awards': 'Flights on points',
  '/how-to/currency': 'Currency converter',
  '/pricing': 'Pricing',
  '/credits': 'Travel credits',
  '/credits/about': 'How Travel credits work',
  '/pro': 'For travel planners',
  '/trips/new': 'New trip',
  '/trips/ai': 'AI trip planner',
  '/planners': 'Travel planners',
  '/clients': 'Clients',
  '/business': 'For businesses',
  '/admin': 'Admin',
};
/** Pages inside a city (/places/<city>/<part>) that never named themselves. */
const CITY_PART: Record<string, string> = {
  'see-and-do': 'See & do',
  'eat-and-drink': 'Eat & drink',
  'things-to-do': 'Things to do',
  experiences: 'Experiences',
  days: 'Sample days',
  areas: 'Neighbourhoods',
  events: 'Events',
  lists: 'Lists',
  stays: 'Stays',
  'day-trips': 'Day trips',
  trips: 'Trips',
  people: "Who's visited",
};
const SEGMENT: Record<string, string> = {
  trips: 'Trip',
  places: 'City',
  lists: 'List',
  lounges: 'Lounge',
  airports: 'Airport',
  airlines: 'Airline',
  people: 'Profile',
  u: 'Profile',
  rewards: 'Rewards',
  'hotel-brands': 'Hotel brand',
  support: 'Help & support',
  business: 'Your business',
  planners: 'Travel planner',
};
const titleCase = (slug: string) => decodeURIComponent(slug).replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** A short name for a page (what it calls itself, else one worked out from the path). */
export function pageLabel(path: string): string {
  return labelFor(path);
}

function labelFor(path: string): string {
  const named = titles.get(path);
  if (named) return named;
  if (STATIC[path]) return STATIC[path];
  const parts = path.split('/').filter(Boolean);
  if (/^\/(flights|hotels)\/search$/.test(path)) return 'Search';
  if (parts[0] === 'places' && parts.length >= 2) {
    const city = titleCase(parts[1]);
    if (parts.length === 2) return city;
    if (parts[2] === 'guide') return `${city} guide`;
    if (parts.length === 3 && CITY_PART[parts[2]]) return `${CITY_PART[parts[2]]} in ${city}`;
    if (parts[2] === 'areas' && parts.length >= 4) {
      const area = titleCase(parts[3]);
      if (parts[4] === 'guide') return `${area} guide`;
      return parts[4] && CITY_PART[parts[4]] ? `${CITY_PART[parts[4]]} in ${area}` : area;
    }
    return city;
  }
  if (parts[0] === 'people' && parts[2] === 'badges') return 'Badges';
  if (parts[0] === 'admin') return 'Admin';
  if (parts[0] === 'clients' && parts.length === 2) return 'Client';
  return SEGMENT[parts[0]] ?? 'Back';
}

/** The page the visitor came from, or undefined when there is no in-app history (or it is this page). */
export function previousPage(current: string): { path: string; label: string } | undefined {
  const top = stack[stack.length - 1];
  const prev = top === current ? stack[stack.length - 2] : top;
  if (!prev || prev === current) return undefined;
  return { path: prev, label: labelFor(prev) };
}

const hrefPath = (h: Href) => (typeof h === 'string' ? h : (h as { pathname: string }).pathname).split('?')[0];

/**
 * What a back link should say and do. When the visitor reached this page from another page inside the
 * app, it is named after that page ("← Flights guides") and steps back in history, so filters and scroll
 * are kept. Opened directly, from outside, or after a reload, it falls back to the page's logical parent.
 * `same` lists other addresses of the parent (a profile is also /u/<handle>). `title` names this page for
 * the next page's back link.
 */
export function useBack(parent: { label: string; href: Href } | undefined, opts: { same?: string[]; title?: string } = {}) {
  const here = usePathname();
  usePageTitle(opts.title);
  const prev = previousPage(here);
  const parentLabel = parent?.label.replace(/^←\s*/, '');
  const parentPaths = parent ? [hrefPath(parent.href), ...(opts.same ?? [])] : [];
  const prevIsParent = !!prev && parentPaths.includes(prev.path);
  const label = prev && !prevIsParent ? prev.label : (parentLabel ?? prev?.label);
  const go = () => {
    if (prev && router.canGoBack()) router.back();
    else if (prev) router.push(prev.path as Href);
    else if (parent) router.push(parent.href);
  };
  return { label, go, href: prev ? (prev.path as Href) : parent?.href, smart: !!prev && !prevIsParent };
}
