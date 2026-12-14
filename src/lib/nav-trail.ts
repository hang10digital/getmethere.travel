import { useEffect } from 'react';
import { usePathname } from 'expo-router';

/**
 * Where the visitor has been inside the app, so a detail page can offer "← Trip to Lisbon" or "← Search"
 * rather than always going to its parent. It lives only in memory: a fresh load or a direct link has no
 * trail, and the page falls back to its logical parent (the city, All cities, ...).
 */
const stack: string[] = [];
const titles = new Map<string, string>();

/** Called by the root layout on every route change. Going back pops the trail; anything else pushes. */
export function recordPath(path: string) {
  if (stack[stack.length - 1] === path) return;
  if (stack.length > 1 && stack[stack.length - 2] === path) stack.pop();
  else stack.push(path);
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
  '/cities': 'All cities',
  '/saved': 'Saved',
  '/trips': 'My travel',
  '/flights': 'Flights',
  '/hotels': 'Hotels',
  '/lounges': 'Lounges',
  '/people': 'People',
  '/friends': 'Friends',
  '/airports': 'Airports',
  '/airlines': 'Airlines',
  '/hotel-brands': 'Hotel brands',
  '/rewards': 'Rewards',
  '/wallet': 'Wallet',
  '/settings': 'Settings',
  '/account': 'Account',
  '/support': 'Help & support',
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
};
const titleCase = (slug: string) => decodeURIComponent(slug).replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function labelFor(path: string): string {
  const named = titles.get(path);
  if (named) return named;
  if (STATIC[path]) return STATIC[path];
  const parts = path.split('/').filter(Boolean);
  if (/^\/(flights|hotels)\/search$/.test(path)) return 'Search';
  if (parts[0] === 'places' && parts.length === 2) return titleCase(parts[1]);
  return SEGMENT[parts[0]] ?? 'Back';
}

/** The page the visitor came from, or undefined when there is no in-app history (or it is this page). */
export function previousPage(current: string): { path: string; label: string } | undefined {
  const top = stack[stack.length - 1];
  const prev = top === current ? stack[stack.length - 2] : top;
  if (!prev || prev === current) return undefined;
  return { path: prev, label: labelFor(prev) };
}
