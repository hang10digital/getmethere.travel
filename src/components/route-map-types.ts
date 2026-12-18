import type { RouteMode } from '@/lib/route-facts';

export type RouteMapStop = { key: string; name: string; country?: string };
/** Where the trip starts from (their home) or goes back to, and how ('' or missing: guessed from the distance). */
export type RouteMapEnd = { name: string; country?: string; mode?: RouteMode };
export type RouteMapProps = {
  stops: RouteMapStop[];
  /** How people went between each pair of stops ('' unknown): flights draw as dashed arcs. */
  modes?: RouteMode[];
  /** Cities to suggest, as faint pins the traveller can tap to add. */
  ideas?: RouteMapStop[];
  onIdea?: (key: string) => void;
  /** Tapping a stop's pin. */
  onStop?: (index: number) => void;
  /** Their home, before the first stop: a small house pin and a quiet dotted leg (a drive follows the road). */
  from?: RouteMapEnd | null;
  /** Home again, after the last stop. */
  back?: RouteMapEnd | null;
  height?: number;
  /** The Explore route this map shows, so it uses the points the nightly map check stored. */
  routeKey?: string;
};
