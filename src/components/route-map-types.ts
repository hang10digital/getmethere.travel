import type { RouteMode } from '@/lib/route-facts';

export type RouteMapStop = { key: string; name: string; country?: string };
export type RouteMapProps = {
  stops: RouteMapStop[];
  /** How people went between each pair of stops ('' unknown): flights draw as dashed arcs. */
  modes?: RouteMode[];
  /** Cities to suggest, as faint pins the traveller can tap to add. */
  ideas?: RouteMapStop[];
  onIdea?: (key: string) => void;
  /** Tapping a stop's pin. */
  onStop?: (index: number) => void;
  height?: number;
};
