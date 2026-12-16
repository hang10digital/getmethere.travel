import type { ImageSource } from "expo-image";

import type { BadgeReport } from "./badges";

/**
 * The built-in library of profile pictures, so every traveller has an image even before they upload one.
 *
 * - Illustrations are our own flat travel drawings, bundled with the app (scripts/avatars/make.py draws them).
 *   A profile stores them as `lib:<name>` in avatar_url.
 * - Travel photos are destination shots from Unsplash (free to use under the Unsplash License), the same
 *   ones used as sample trip covers. A profile stores their full URL. No faces of real people.
 *
 * Someone with no avatar_url gets an illustration picked from their id, so it never changes between visits.
 */
export type LibraryAvatar = { id: string; label: string; source?: number };

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=400&h=400&q=80&auto=format&fit=crop`;

export const ILLUSTRATIONS: LibraryAvatar[] = [
  {
    id: "lib:plane",
    label: "Plane",
    source: require("@/assets/avatars/plane.png"),
  },
  {
    id: "lib:beach",
    label: "Beach sunset",
    source: require("@/assets/avatars/beach.png"),
  },
  {
    id: "lib:mountains",
    label: "Mountains",
    source: require("@/assets/avatars/mountains.png"),
  },
  {
    id: "lib:balloon",
    label: "Hot air balloon",
    source: require("@/assets/avatars/balloon.png"),
  },
  {
    id: "lib:compass",
    label: "Compass",
    source: require("@/assets/avatars/compass.png"),
  },
  {
    id: "lib:camera",
    label: "Camera",
    source: require("@/assets/avatars/camera.png"),
  },
  {
    id: "lib:suitcase",
    label: "Suitcase",
    source: require("@/assets/avatars/suitcase.png"),
  },
  {
    id: "lib:surf",
    label: "Surf",
    source: require("@/assets/avatars/surf.png"),
  },
  {
    id: "lib:desert",
    label: "Desert",
    source: require("@/assets/avatars/desert.png"),
  },
  {
    id: "lib:aurora",
    label: "Northern lights",
    source: require("@/assets/avatars/aurora.png"),
  },
  {
    id: "lib:lighthouse",
    label: "Lighthouse",
    source: require("@/assets/avatars/lighthouse.png"),
  },
  {
    id: "lib:sailboat",
    label: "Sailboat",
    source: require("@/assets/avatars/sailboat.png"),
  },
  {
    id: "lib:camping",
    label: "Camping",
    source: require("@/assets/avatars/camping.png"),
  },
  {
    id: "lib:city",
    label: "City lights",
    source: require("@/assets/avatars/city.png"),
  },
  {
    id: "lib:train",
    label: "Train",
    source: require("@/assets/avatars/train.png"),
  },
  {
    id: "lib:globe",
    label: "Globe",
    source: require("@/assets/avatars/globe.png"),
  },
  {
    id: "lib:pin",
    label: "Map pin",
    source: require("@/assets/avatars/pin.png"),
  },
  {
    id: "lib:island",
    label: "Island",
    source: require("@/assets/avatars/island.png"),
  },
  {
    id: "lib:volcano",
    label: "Volcano",
    source: require("@/assets/avatars/volcano.png"),
  },
  {
    id: "lib:snow",
    label: "Snowy peaks",
    source: require("@/assets/avatars/snow.png"),
  },
  {
    id: "lib:cablecar",
    label: "Cable car",
    source: require("@/assets/avatars/cablecar.png"),
  },
  {
    id: "lib:ferris",
    label: "Ferris wheel",
    source: require("@/assets/avatars/ferris.png"),
  },
  {
    id: "lib:forest",
    label: "Forest",
    source: require("@/assets/avatars/forest.png"),
  },
  {
    id: "lib:passport",
    label: "Passport",
    source: require("@/assets/avatars/passport.png"),
  },
];

export const TRAVEL_PHOTOS: LibraryAvatar[] = [
  { id: unsplash("1511739001486-6bfe10ce785f"), label: "Paris" },
  { id: unsplash("1552832230-c0197dd311b5"), label: "Rome" },
  { id: unsplash("1578469645742-46cae010e5d4"), label: "Kyoto" },
  { id: unsplash("1585208798174-6cedd86e019a"), label: "Lisbon" },
  { id: unsplash("1503104538136-7491acef4d5d"), label: "Iceland" },
  { id: unsplash("1414862625453-d87604a607e4"), label: "Croatian coast" },
  { id: unsplash("1443632864897-14973fa006cf"), label: "Utah" },
  { id: unsplash("1483729558449-99ef09a8c325"), label: "Rio de Janeiro" },
  { id: unsplash("1512017615494-fdf6146235ff"), label: "Queenstown" },
  { id: unsplash("1526029655228-b7ee496c7819"), label: "Uyuni salt flats" },
  { id: unsplash("1530735606451-8f5f13955328"), label: "Cinque Terre" },
  { id: unsplash("1534106474077-f9e9c6f5a47c"), label: "Dolomites" },
  { id: unsplash("1538279288577-f2551fb138ba"), label: "Himalayas" },
  { id: unsplash("1542047078441-229be3aa1f12"), label: "Lofoten" },
  { id: unsplash("1545161296-d9c2c241f2ad"), label: "Swiss Alps" },
  { id: unsplash("1554357475-accb8a88a330"), label: "Petra" },
  { id: unsplash("1555400038-63f5ba517a47"), label: "Bali" },
  { id: unsplash("1558517286-8a9cb0b8c793"), label: "Patagonia" },
  { id: unsplash("1569383746724-6f1b882b8f46"), label: "Chefchaouen" },
  { id: unsplash("1580145575237-75fec2a0320b"), label: "Safari" },
  { id: unsplash("1587595431973-160d0d94add1"), label: "Machu Picchu" },
  { id: unsplash("1590523277543-a94d2e4eb00b"), label: "Maldives" },
  { id: unsplash("1599283787923-51b965a58b05"), label: "Angkor" },
  { id: unsplash("1602008194020-13ac6665ebdb"), label: "Santorini" },
];

/**
 * Traveller skins: cartoon travellers (scripts/avatars/skins.py) a person can wear as their profile picture,
 * like a skin in a game. Three are free; the rest unlock with a badge level (the kit matches the badge: the
 * pilot from flights, the diver from diving) or, for the rarest, a traveller rank. Stored as `lib:skin-<name>`
 * in avatar_url like any library picture, so no extra column. Locks are checked in the app: the picture is
 * only for fun, so nothing on the server needs to stop someone wearing one early.
 */
export type SkinUnlock =
  | { track: string; level: number; label: string }
  | { rank: number; label: string }
  | null;
export type Skin = LibraryAvatar & { unlock: SkinUnlock };

const skin = (
  name: string,
  label: string,
  source: number,
  unlock: SkinUnlock,
): Skin => ({ id: `lib:skin-${name}`, label, source, unlock });

export const SKINS: Skin[] = [
  skin(
    "backpacker",
    "Backpacker",
    require("@/assets/avatars/skin-backpacker.png"),
    null,
  ),
  skin(
    "daytripper",
    "Day tripper",
    require("@/assets/avatars/skin-daytripper.png"),
    null,
  ),
  skin(
    "citywalker",
    "City walker",
    require("@/assets/avatars/skin-citywalker.png"),
    null,
  ),
  skin(
    "photographer",
    "Photographer",
    require("@/assets/avatars/skin-photographer.png"),
    { track: "icons", level: 1, label: "See a world-famous sight" },
  ),
  skin("foodie", "Foodie", require("@/assets/avatars/skin-foodie.png"), {
    track: "food",
    level: 2,
    label: "Food and drink, level 2",
  }),
  skin("camper", "Camper", require("@/assets/avatars/skin-camper.png"), {
    track: "camping",
    level: 1,
    label: "Go camping",
  }),
  skin("pilot", "Pilot", require("@/assets/avatars/skin-pilot.png"), {
    track: "flights",
    level: 3,
    label: "Flights taken, level 3",
  }),
  skin(
    "railrider",
    "Rail rider",
    require("@/assets/avatars/skin-railrider.png"),
    { track: "trains", level: 2, label: "Train journeys, level 2" },
  ),
  skin("captain", "Captain", require("@/assets/avatars/skin-captain.png"), {
    track: "boats",
    level: 2,
    label: "Boats and ferries, level 2",
  }),
  skin(
    "roadtripper",
    "Road tripper",
    require("@/assets/avatars/skin-roadtripper.png"),
    { track: "road-trips", level: 2, label: "Road trips, level 2" },
  ),
  skin("surfer", "Surfer", require("@/assets/avatars/skin-surfer.png"), {
    track: "beaches",
    level: 2,
    label: "Beaches, level 2",
  }),
  skin("diver", "Diver", require("@/assets/avatars/skin-diver.png"), {
    track: "diving",
    level: 1,
    label: "Go diving or snorkelling",
  }),
  skin(
    "mountaineer",
    "Mountaineer",
    require("@/assets/avatars/skin-mountaineer.png"),
    { track: "altitude", level: 2, label: "Highest place, level 2" },
  ),
  skin("explorer", "Explorer", require("@/assets/avatars/skin-explorer.png"), {
    track: "continents",
    level: 3,
    label: "Continents, level 3",
  }),
  skin(
    "globetrotter",
    "Globetrotter",
    require("@/assets/avatars/skin-globetrotter.png"),
    { track: "countries", level: 4, label: "Countries visited, level 4" },
  ),
  skin(
    "jetsetter",
    "Jet-setter",
    require("@/assets/avatars/skin-jetsetter.png"),
    { rank: 7, label: "Reach Jet-setter rank" },
  ),
  skin("nomad", "Nomad", require("@/assets/avatars/skin-nomad.png"), {
    rank: 8,
    label: "Reach Nomad rank",
  }),
  skin("legend", "Legend", require("@/assets/avatars/skin-legend.png"), {
    rank: 10,
    label: "Reach Legend rank",
  }),
];

/** Whether a skin is unlocked for a traveller's badges. Without a report (still loading) only free ones are. */
export function skinUnlocked(
  s: Skin,
  report: BadgeReport | undefined,
): boolean {
  const u = s.unlock;
  if (!u) return true;
  if (!report) return false;
  if ("rank" in u) return report.rank.tier >= u.rank; // the rank (1 to 10), not the level
  const t = report.tracks.find((x) => x.id === u.track);
  if (!t) return false;
  const b = t.badges[Math.min(u.level, t.badges.length) - 1];
  return !!b?.earned;
}

/** True for a traveller skin. */
export const isSkin = (avatarUrl: string | undefined | null) =>
  !!avatarUrl?.startsWith("lib:skin-");

const byId = new Map<string, LibraryAvatar>(
  [...ILLUSTRATIONS, ...SKINS].map((a) => [a.id, a]),
);

/** The illustration a person gets when they haven't picked or uploaded a picture. */
export function defaultAvatar(userId: string): LibraryAvatar {
  let h = 0;
  for (const c of userId) h = (h * 33 + c.charCodeAt(0)) | 0;
  return ILLUSTRATIONS[Math.abs(h) % ILLUSTRATIONS.length];
}

/** Turns a stored avatar_url (an uploaded photo, a library photo or `lib:<name>`) into something an Image can show. */
export function avatarSource(
  avatarUrl: string | undefined | null,
  userId: string,
): ImageSource | number {
  if (avatarUrl?.startsWith("lib:"))
    return (byId.get(avatarUrl) ?? defaultAvatar(userId)).source!;
  if (avatarUrl) return { uri: avatarUrl };
  return defaultAvatar(userId).source!;
}

/** True when the picture came from the library rather than the person's own upload. */
export function isLibraryAvatar(avatarUrl: string | undefined | null): boolean {
  return (
    !!avatarUrl &&
    (avatarUrl.startsWith("lib:") ||
      TRAVEL_PHOTOS.some((p) => p.id === avatarUrl))
  );
}
