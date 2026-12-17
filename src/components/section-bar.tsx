import { type ExploreTab } from './explore-ui';

// The six-section icon band (PR 430) is gone: the sections are in the main navigation now (main-nav.tsx).

/** First path segment → the Discover section it belongs to: the section's own pages and its detail pages. */
const SECTION_OF: Record<string, ExploreTab> = {
  discover: 'world',
  world: 'world',
  cities: 'world',
  places: 'world',
  countries: 'world',
  lists: 'world',
  flights: 'flights',
  airports: 'flights',
  airlines: 'flights',
  lounges: 'flights',
  hotels: 'hotels',
  'hotel-brands': 'hotels',
  rewards: 'rewards',
  resources: 'resources',
  'how-to': 'resources',
  news: 'resources',
  questions: 'world',
};

/** Which Discover section a page sits in (a tab page or a detail page like a city or an airport), or null. */
export function discoverSectionFor(pathname: string): ExploreTab | null {
  return SECTION_OF[pathname.split('/').filter(Boolean)[0] ?? ''] ?? null;
}
