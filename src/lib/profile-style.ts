import type { BadgeReport } from "./badges";
import type { Unlock } from "./avatars";
import { unlockMet } from "./avatars";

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
    id: "sky",
    label: "Sky",
    colors: ["#7cc4f5", "#d9f0ff", "#4a90e2"],
    unlock: rank(2, "Stroller"),
  },
  {
    id: "bronze",
    label: "Bronze",
    colors: ["#b08d57", "#e6c08a", "#8a6a3c"],
    unlock: rank(4, "Pathfinder"),
  },
  {
    id: "silver",
    label: "Silver",
    colors: ["#c0c7cf", "#f5f7fa", "#9aa3ad"],
    unlock: rank(6, "Navigator"),
  },
  {
    id: "sunset",
    label: "Sunset",
    colors: ["#ff7e5f", "#feb47b", "#ff5e9c"],
    unlock: rank(7, "Jet-setter"),
  },
  {
    id: "gold",
    label: "Gold",
    colors: ["#f2c14e", "#fff1b8", "#c9952a"],
    unlock: rank(8, "Nomad"),
  },
  {
    id: "aurora",
    label: "Aurora",
    colors: ["#43e0a1", "#2bb3d9", "#8e5cf7"],
    unlock: rank(9, "Odyssey"),
  },
  {
    id: "diamond",
    label: "Diamond",
    colors: ["#7de2fc", "#b9b6e5", "#ffd6f5", "#7de2fc"],
    unlock: rank(10, "Legend"),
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
  { id: "dot", label: "Dot", unlock: null },
  {
    id: "heart",
    label: "Heart",
    unlock: badge("cities", 2, "Cities visited, level 2"),
  },
  {
    id: "flag",
    label: "Flag",
    unlock: badge("countries", 2, "Countries visited, level 2"),
  },
  {
    id: "plane",
    label: "Plane",
    unlock: badge("flights", 2, "Flights taken, level 2"),
  },
  {
    id: "star",
    label: "Star",
    unlock: badge("wonders", 1, "See a wonder of the world"),
  },
];

export const ringOf = (style: ProfileStyle | undefined) =>
  RINGS.find((r) => r.id === style?.ring);
export const pinStyleOf = (style: ProfileStyle | undefined) =>
  PIN_STYLES.find((p) => p.id === style?.pins)?.id ?? "dot";

/** Whether something is unlocked, for a traveller's own badges. */
export const unlocked = (u: Unlock, report: BadgeReport | undefined) =>
  unlockMet(u, report);

/** Every badge level a traveller has earned, best finish first: the titles they can pick from. */
export function titleChoices(report: BadgeReport) {
  return [...report.earned].sort(
    (a, b) => b.metal - a.metal || a.name.localeCompare(b.name),
  );
}

/**
 * The title to show under a name, if it's still earned (a hidden country or a deleted trip can take a badge
 * back, and visitors only count the trips they can see).
 */
export function shownTitle(
  style: ProfileStyle | undefined,
  report: BadgeReport | undefined,
) {
  if (!style?.title || !report) return undefined;
  return report.earned.find((b) => b.key === style.title);
}

/** Pinned badges first (still earned ones only), then the rest of `list` in its own order. */
export function pinnedFirst<T extends { trackId: string }>(
  list: T[],
  style: ProfileStyle | undefined,
): T[] {
  const pins = (style?.showcase ?? []).slice(0, 3);
  const pinned = pins
    .map((id) => list.find((b) => b.trackId === id))
    .filter((b): b is T => !!b);
  return [...pinned, ...list.filter((b) => !pinned.includes(b))];
}

/** Keeps only what the column should hold, so odd values never reach the database. */
export function cleanStyle(s: ProfileStyle): ProfileStyle {
  const out: ProfileStyle = {};
  if (s.ring && RINGS.some((r) => r.id === s.ring)) out.ring = s.ring;
  if (s.title && /^[a-z0-9-]{1,60}$/.test(s.title)) out.title = s.title;
  const pins = (s.showcase ?? [])
    .filter((id) => /^[a-z0-9-]{1,40}$/.test(id))
    .slice(0, 3);
  if (pins.length) out.showcase = pins;
  if (s.pins && s.pins !== "dot" && PIN_STYLES.some((p) => p.id === s.pins))
    out.pins = s.pins;
  return out;
}
