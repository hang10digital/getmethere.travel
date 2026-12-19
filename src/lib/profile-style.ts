import type { BadgeReport } from './badges';
import type { Unlock } from './avatars';
import { unlockMet } from './avatars';

/**
 * How a traveller dresses up their profile (Settings → Customize profile): things they unlock with badges
 * and ranks, kept apart from Edit profile because not everyone cares. Saved as one jsonb column,
 * profiles.profile_style (profile-style.sql), and shown to everyone who can see the profile.
 *
 * Like skins, unlocks are checked in the app: a choice is only offered once it's earned.
 */
export type ProfileStyle = {
  /** A ring around the profile picture, by rank (RINGS id). */
  ring?: string;
  /** A badge level shown as a title under the name: the Badge key ("sleeper-trains-1"). */
  title?: string;
  /** Up to three badges (track ids) pinned first on the profile. */
  showcase?: string[];
  /** How cities look on the profile world map (PIN_STYLES id). */
  pins?: string;
  /** The colour of the countries you've been to on the profile map (MAP_COLORS id), unlocked by rank. */
  mapColor?: string;
  /** An illustrated profile cover (COVERS id), shown instead of the cover photo. */
  cover?: string;
  /** Stamp stickers on trip cards for badges earned on that trip. */
  stickers?: boolean;
};

export type Ring = {
  id: string;
  label: string;
  colors: [string, string, ...string[]];
  unlock: Unlock;
};
const rank = (tier: number, name: string): Unlock => ({
  rank: tier,
  label: `Reach ${name}`,
});

/** Picture rings, one every couple of ranks, from a soft bronze to an iridescent Legend ring. */
export const RINGS: Ring[] = [
  {
    id: 'sky',
    label: 'Sky',
    colors: ['#7cc4f5', '#d9f0ff', '#4a90e2'],
    unlock: rank(2, 'Stroller'),
  },
  {
    id: 'bronze',
    label: 'Bronze',
    colors: ['#b08d57', '#e6c08a', '#8a6a3c'],
    unlock: rank(4, 'Pathfinder'),
  },
  {
    id: 'silver',
    label: 'Silver',
    colors: ['#c0c7cf', '#f5f7fa', '#9aa3ad'],
    unlock: rank(6, 'Navigator'),
  },
  {
    id: 'sunset',
    label: 'Sunset',
    colors: ['#ff7e5f', '#feb47b', '#ff5e9c'],
    unlock: rank(7, 'Jet-setter'),
  },
  {
    id: 'gold',
    label: 'Gold',
    colors: ['#f2c14e', '#fff1b8', '#c9952a'],
    unlock: rank(8, 'Nomad'),
  },
  {
    id: 'aurora',
    label: 'Aurora',
    colors: ['#43e0a1', '#2bb3d9', '#8e5cf7'],
    unlock: rank(9, 'Odyssey'),
  },
  {
    id: 'diamond',
    label: 'Diamond',
    colors: ['#7de2fc', '#b9b6e5', '#ffd6f5', '#7de2fc'],
    unlock: rank(10, 'Legend'),
  },
];

export type PinStyle = { id: string; label: string; unlock: Unlock };
const badge = (track: string, level: number, label: string): Unlock => ({
  track,
  level,
  label,
});

/** Map pin shapes. The plain dot is free; the rest are earned. */
export const PIN_STYLES: PinStyle[] = [
  { id: 'dot', label: 'Dot', unlock: null },
  {
    id: 'heart',
    label: 'Heart',
    unlock: badge('cities', 2, 'Cities visited, level 2'),
  },
  {
    id: 'flag',
    label: 'Flag',
    unlock: badge('countries', 2, 'Countries visited, level 2'),
  },
  {
    id: 'plane',
    label: 'Plane',
    unlock: badge('flights', 2, 'Flights taken, level 2'),
  },
  {
    id: 'star',
    label: 'Star',
    unlock: badge('wonders', 1, 'See a wonder of the world'),
  },
  {
    id: 'sun',
    label: 'Sun',
    unlock: badge('beaches', 1, 'Spend a day at a beach'),
  },
  {
    id: 'tree',
    label: 'Tree',
    unlock: badge('national-parks', 1, 'Visit a national park'),
  },
  {
    id: 'peak',
    label: 'Peak',
    unlock: badge('volcanoes', 1, 'Visit a volcano'),
  },
  {
    id: 'gem',
    label: 'Gem',
    unlock: badge('continents', 2, 'Continents, level 2'),
  },
  {
    id: 'sail',
    label: 'Sail',
    unlock: badge('cruises', 1, 'Go on a cruise'),
  },
];

export type MapColor = { id: string; label: string; color: string; unlock: Unlock };

/** Colours for the countries you've been to on your profile map. The app green is free; one more opens at every rank. */
export const MAP_COLORS: MapColor[] = [
  { id: 'green', label: 'Teal', color: '#0E9F8B', unlock: null },
  { id: 'ocean', label: 'Ocean', color: '#2F7FE0', unlock: rank(2, 'Stroller') },
  { id: 'coral', label: 'Coral', color: '#F0674F', unlock: rank(3, 'Rover') },
  { id: 'violet', label: 'Violet', color: '#8B5CF6', unlock: rank(4, 'Pathfinder') },
  { id: 'gold', label: 'Gold', color: '#E2A91E', unlock: rank(5, 'Trailblazer') },
  { id: 'rose', label: 'Rose', color: '#EC5C9A', unlock: rank(6, 'Navigator') },
  { id: 'lime', label: 'Lime', color: '#7CC32E', unlock: rank(7, 'Jet-setter') },
  { id: 'ember', label: 'Ember', color: '#E5532D', unlock: rank(8, 'Nomad') },
  { id: 'aurora', label: 'Aurora', color: '#2DD4BF', unlock: rank(9, 'Odyssey') },
  { id: 'diamond', label: 'Diamond', color: '#7DD3FC', unlock: rank(10, 'Legend') },
];

export type Cover = { id: string; label: string; source: number; unlock: Unlock };
const cover = (id: string, label: string, source: number, unlock: Unlock): Cover => ({ id, label, source, unlock });

/** Illustrated profile covers (scripts/avatars/covers.py), each earned with a badge. */
export const COVERS: Cover[] = [
  cover('alpine', 'Alpine lake', require('@/assets/covers/alpine.png'), badge('lakes', 1, 'Spend time at a lake')),
  cover('rooftops', 'Old town', require('@/assets/covers/rooftops.png'), badge('cities', 2, 'Cities visited, level 2')),
  cover('lagoon', 'Island lagoon', require('@/assets/covers/lagoon.png'), badge('island-days', 1, 'Visit an island')),
  cover('sailing', 'Open sea', require('@/assets/covers/sailing.png'), badge('sailing', 1, 'Go on a sailing or boat trip')),
  cover('blossom', 'Cherry blossom', require('@/assets/covers/blossom.png'), badge('gardens', 1, 'Visit a garden')),
  cover('lanterns', 'Lantern night', require('@/assets/covers/lanterns.png'), badge('festivals', 1, 'Go to a festival')),
  cover('skyline', 'City lights', require('@/assets/covers/skyline.png'), badge('megacities', 1, 'Visit a megacity')),
  cover('dunes', 'Desert dunes', require('@/assets/covers/dunes.png'), badge('deserts', 1, 'Go into a desert')),
  cover('jungle', 'Rainforest', require('@/assets/covers/jungle.png'), badge('jungle', 1, 'Explore a jungle or rainforest')),
  cover('savanna', 'Savanna', require('@/assets/covers/savanna.png'), badge('wildlife', 2, 'Wildlife in the wild, level 2')),
  cover('northern', 'Northern sky', require('@/assets/covers/northern.png'), badge('northern-lights', 1, 'See the northern lights')),
  cover('worldmap', 'World map', require('@/assets/covers/worldmap.png'), badge('continents', 3, 'Continents, level 3')),
  cover('volcano', 'Volcano', require('@/assets/covers/volcano.png'), badge('volcanoes', 1, 'Visit a volcano')),
  cover('falls', 'Waterfall', require('@/assets/covers/falls.png'), badge('waterfalls', 1, 'See a waterfall')),
  cover('castle', 'Castle', require('@/assets/covers/castle.png'), badge('castles', 1, 'Visit a castle or palace')),
  cover('snowy', 'Ski village', require('@/assets/covers/snowy.png'), badge('ski', 1, 'Hit the slopes')),
  cover('vineyard', 'Vineyard', require('@/assets/covers/vineyard.png'), badge('wineries', 1, 'Visit a winery')),
  cover('lighthouse', 'Lighthouse coast', require('@/assets/covers/lighthouse.png'), badge('lighthouses', 1, 'Visit a lighthouse')),
  cover('canyon', 'Canyon', require('@/assets/covers/canyon.png'), badge('canyons', 1, 'See a canyon or gorge')),
  cover('starry', 'Starry night', require('@/assets/covers/starry.png'), badge('stargazing', 1, 'Go stargazing')),
  cover('glacier', 'Glacier', require('@/assets/covers/glacier.png'), badge('glaciers', 1, 'See a glacier')),
  cover('temple', 'Temple', require('@/assets/covers/temple.png'), badge('sacred', 1, 'Visit a temple or church')),
];

export const coverOf = (style: ProfileStyle | undefined) => COVERS.find((c) => c.id === style?.cover);

export const ringOf = (style: ProfileStyle | undefined) => RINGS.find((r) => r.id === style?.ring);
/** The colour for visited countries: their pick, or undefined for the app green. */
export const mapColorOf = (style: ProfileStyle | undefined) => MAP_COLORS.find((m) => m.id === style?.mapColor && m.unlock !== null)?.color;
export const pinStyleOf = (style: ProfileStyle | undefined) => PIN_STYLES.find((p) => p.id === style?.pins)?.id ?? 'dot';

/** Whether something is unlocked, for a traveller's own badges. */
export const unlocked = (u: Unlock, report: BadgeReport | undefined) => unlockMet(u, report);

/** A finished badge: the last level of its track, earned. Only these can be a title or pinned. */
export const isFinished = (b: { earned: boolean; level: number; levels: number }) => b.earned && b.level === b.levels;

/** Every badge a traveller has finished (its last level), best finish first: the titles they can pick from. */
export function titleChoices(report: BadgeReport) {
  return report.earned.filter(isFinished).sort((a, b) => b.metal - a.metal || a.name.localeCompare(b.name));
}

/**
 * The title to show under a name, if it's still earned (a hidden country or a deleted trip can take a badge
 * back, and visitors only count the trips they can see).
 */
export function shownTitle(style: ProfileStyle | undefined, report: BadgeReport | undefined) {
  if (!style?.title || !report) return undefined;
  return report.earned.find((b) => b.key === style.title && isFinished(b));
}

/** Pinned badges first (still earned ones only), then the rest of `list` in its own order. */
export function pinnedFirst<T extends { trackId: string }>(list: T[], style: ProfileStyle | undefined): T[] {
  const pins = (style?.showcase ?? []).slice(0, 3);
  const pinned = pins.map((id) => list.find((b) => b.trackId === id)).filter((b): b is T => !!b);
  return [...pinned, ...list.filter((b) => !pinned.includes(b))];
}

/** Keeps only what the column should hold, so odd values never reach the database. */
export function cleanStyle(s: ProfileStyle): ProfileStyle {
  const out: ProfileStyle = {};
  if (s.ring && RINGS.some((r) => r.id === s.ring)) out.ring = s.ring;
  if (s.title && /^[a-z0-9-]{1,60}$/.test(s.title)) out.title = s.title;
  const pins = (s.showcase ?? []).filter((id) => /^[a-z0-9-]{1,40}$/.test(id)).slice(0, 3);
  if (pins.length) out.showcase = pins;
  if (s.pins && s.pins !== 'dot' && PIN_STYLES.some((p) => p.id === s.pins)) out.pins = s.pins;
  if (s.mapColor && s.mapColor !== 'green' && MAP_COLORS.some((m) => m.id === s.mapColor)) out.mapColor = s.mapColor;
  if (s.cover && COVERS.some((c) => c.id === s.cover)) out.cover = s.cover;
  if (s.stickers === true) out.stickers = true;
  return out;
}
