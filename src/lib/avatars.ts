import type { ImageSource } from "expo-image";

import type { BadgeReport } from "./badges";
import { SKIN_DEFAULTS, SKIN_FILES } from "./skin-files";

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
 * like a skin in a game. Three are free; most unlock with a badge level (the kit matches the badge: the
 * pilot from flights, the skier from the slopes) and the rarest with a traveller rank. Stored as
 * `lib:skin-<name>` in avatar_url like any library picture, so no extra column. Locks are checked in the app:
 * the picture is only for fun, so nothing on the server needs to stop someone wearing one early.
 *
 * Every skin comes in two looks (m, f) and six skin tones (1 light to 6 deep), all unlocked together:
 * `lib:skin-<name>-<look><tone>`, e.g. `lib:skin-pilot-f5`. The plain `lib:skin-<name>` is the look and tone it
 * was first drawn in, so pictures people already wear don't change.
 */
export type Unlock =
  | { track: string; level: number; label: string }
  | { rank: number; label: string }
  | null;
export type Look = "m" | "f";
export type Skin = LibraryAvatar & {
  name: string;
  look: Look;
  tone: number;
  unlock: Unlock;
};

/** The six skin tones, for the swatches in the picker (same colours as skins.py). */
export const SKIN_TONES = [
  "#f6d3b8",
  "#eebd94",
  "#d49a6a",
  "#a86b43",
  "#7a4a2c",
  "#53311d",
];
export const LOOKS: { value: Look; label: string }[] = [
  { value: "m", label: "Male" },
  { value: "f", label: "Female" },
];

const skin = (name: string, label: string, unlock: Unlock): Skin => {
  const d = SKIN_DEFAULTS[name];
  return {
    id: `lib:skin-${name}`,
    name,
    label,
    look: d[0] as Look,
    tone: Number(d[1]),
    source: SKIN_FILES[`${name}-${d}`],
    unlock,
  };
};
const badge = (track: string, level: number, label: string) => ({
  track,
  level,
  label,
});
const rank = (tier: number, name: string) => ({
  rank: tier,
  label: `Reach ${name}`,
});

export const SKINS: Skin[] = [
  skin("backpacker", "Backpacker", null),
  skin("daytripper", "Day tripper", null),
  skin("citywalker", "City walker", null),
  skin(
    "photographer",
    "Photographer",
    badge("icons", 1, "See a world-famous sight"),
  ),
  skin("foodie", "Foodie", badge("food", 2, "Food and drink, level 2")),
  skin("camper", "Camper", badge("camping", 1, "Go camping")),
  skin("pilot", "Pilot", badge("flights", 3, "Flights taken, level 3")),
  skin(
    "railrider",
    "Rail rider",
    badge("trains", 2, "Train journeys, level 2"),
  ),
  skin("captain", "Captain", badge("boats", 2, "Boats and ferries, level 2")),
  skin(
    "roadtripper",
    "Road tripper",
    badge("road-trips", 2, "Road trips, level 2"),
  ),
  skin("surfer", "Surfer", badge("beaches", 2, "Beaches, level 2")),
  skin("diver", "Diver", badge("diving", 1, "Go diving or snorkelling")),
  skin(
    "mountaineer",
    "Mountaineer",
    badge("altitude", 2, "Highest place, level 2"),
  ),
  skin("explorer", "Explorer", badge("continents", 3, "Continents, level 3")),
  skin(
    "globetrotter",
    "Globetrotter",
    badge("countries", 4, "Countries visited, level 4"),
  ),
  skin("skier", "Skier", badge("ski", 1, "Hit the slopes")),
  skin("hiker", "Hiker", badge("hikes", 2, "Hikes and walks, level 2")),
  skin("cruiser", "Cruiser", badge("cruises", 1, "Go on a cruise")),
  skin("winetaster", "Wine taster", badge("wineries", 1, "Visit a winery")),
  skin(
    "loungelover",
    "Lounge lover",
    badge("lounges", 2, "Lounge visits, level 2"),
  ),
  skin("redeye", "Red-eye", badge("red-eyes", 1, "Take a red-eye flight")),
  skin(
    "islandhopper",
    "Island hopper",
    badge("islands", 2, "Island nations, level 2"),
  ),
  skin(
    "safari",
    "Safari guide",
    badge("wildlife", 1, "Go on a safari or wildlife trip"),
  ),
  skin("stargazer", "Stargazer", badge("stargazing", 1, "Go stargazing")),
  skin("cyclist", "Cyclist", badge("cycling", 1, "Go on a bike ride")),
  skin(
    "coffeelover",
    "Coffee lover",
    badge("coffee", 1, "Stop for coffee or tea somewhere famous"),
  ),
  skin(
    "festivalgoer",
    "Festival goer",
    badge("festivals", 1, "Go to a festival"),
  ),
  skin("climber", "Climber", badge("climbing", 1, "Go climbing")),
  skin("kayaker", "Kayaker", badge("paddling", 1, "Go kayaking or rafting")),
  skin("golfer", "Golfer", badge("golf", 1, "Play a round of golf")),
  skin("rancher", "Rancher", badge("horses", 1, "Go horse riding")),
  skin("runner", "Runner", badge("race-day", 1, "Run a race")),
  skin(
    "aurorahunter",
    "Aurora hunter",
    badge("northern-lights", 1, "See the northern lights"),
  ),
  skin("spaday", "Spa day", badge("wellness", 1, "Have a spa or wellness day")),
  skin(
    "ghosthunter",
    "Ghost hunter",
    badge("ghost-tours", 1, "Go somewhere spooky"),
  ),
  skin("artist", "Artist", badge("workshops", 1, "Take a class or workshop")),
  skin("festive", "Festive", badge("christmas", 1, "Spend Christmas away")),
  skin(
    "partystarter",
    "Party starter",
    badge("new-year", 1, "See in the New Year away"),
  ),
  skin("stroller", "Stroller", rank(2, "Stroller")),
  skin("rover", "Rover", rank(3, "Rover")),
  skin("pathfinder", "Pathfinder", rank(4, "Pathfinder")),
  skin("trailblazer", "Trailblazer", rank(5, "Trailblazer")),
  skin("navigator", "Navigator", rank(6, "Navigator")),
  skin("jetsetter", "Jet-setter", rank(7, "Jet-setter")),
  skin("nomad", "Nomad", rank(8, "Nomad")),
  skin("odyssey", "Odyssey", rank(9, "Odyssey")),
  skin("legend", "Legend", rank(10, "Legend")),
  // A couple more choices for each of the top ranks, so high-rank travellers can pick a look.
  skin("cartographer", "Cartographer", rank(6, "Navigator")),
  skin("voyager", "Voyager", rank(6, "Navigator")),
  skin("firstclass", "First class", rank(7, "Jet-setter")),
  skin("aviator", "Aviator", rank(7, "Jet-setter")),
  skin("wanderer", "Wanderer", rank(8, "Nomad")),
  skin("pincollector", "Pin collector", rank(8, "Nomad")),
  skin("timetraveller", "Time traveller", rank(9, "Odyssey")),
  skin("deepdiver", "Deep diver", rank(9, "Odyssey")),
  skin("laurel", "Laurel crown", rank(10, "Legend")),
  skin("phoenix", "Phoenix", rank(10, "Legend")),
];

const skinByName = new Map(SKINS.map((s) => [s.name, s]));

/** The id for a skin in a look and tone (the plain id when that's how it was first drawn). */
export function skinVariantId(s: Skin, look: Look, tone: number): string {
  return look === s.look && tone === s.tone
    ? s.id
    : `lib:skin-${s.name}-${look}${tone}`;
}

/** The picture for a skin in a look and tone. */
export const skinVariantSource = (s: Skin, look: Look, tone: number) =>
  SKIN_FILES[`${s.name}-${look}${tone}`] ?? s.source;

/** Which skin, look and tone a stored `lib:skin-...` id is; undefined for anything else. */
export function parseSkin(
  avatarUrl: string | undefined | null,
): { skin: Skin; look: Look; tone: number } | undefined {
  const m = avatarUrl?.match(/^lib:skin-([a-z]+)(?:-([mf])([1-6]))?$/);
  const s = m ? skinByName.get(m[1]) : undefined;
  if (!s || !m) return undefined;
  return m[2]
    ? { skin: s, look: m[2] as Look, tone: Number(m[3]) }
    : { skin: s, look: s.look, tone: s.tone };
}

/** Whether an unlock rule is met by a traveller's badges. Without a report (still loading) only free ones are. */
export function unlockMet(u: Unlock, report: BadgeReport | undefined): boolean {
  if (!u) return true;
  if (!report) return false;
  if ("rank" in u) return report.rank.tier >= u.rank; // the rank (1 to 10), not the level
  const t = report.tracks.find((x) => x.id === u.track);
  if (!t) return false;
  const b = t.badges[Math.min(u.level, t.badges.length) - 1];
  return !!b?.earned;
}

/** Whether a skin is unlocked for a traveller's badges (every look and tone of it unlocks together). */
export const skinUnlocked = (s: Skin, report: BadgeReport | undefined) =>
  unlockMet(s.unlock, report);

/** What it takes to unlock something, naming the actual badge level ("Earn Frequent flyer"). */
export function unlockNeeds(
  u: Unlock,
  report: BadgeReport | undefined,
): string {
  if (!u) return "Free";
  if ("rank" in u || !report) return u.label;
  const t = report.tracks.find((x) => x.id === u.track);
  const b = t?.badges[Math.min(u.level, t.badges.length) - 1];
  if (!b) return u.label;
  // Must fit on one line under a picture: a long badge name falls back to what to do, then to the badge title.
  if (b.name.length <= 17) return `Earn ${b.name}`;
  const goal = b.goal.replace(/\b1 (\w)/, (_, c: string) =>
    /[aeiou]/i.test(c) ? `an ${c}` : `a ${c}`,
  ); // "See 1 waterfall" -> "See a waterfall"
  if (goal.length <= 22) return goal;
  if (b.name.length <= 18) return `Earn ${b.name}`;
  return `Earn ${t!.title}`;
}

/**
 * Illustrations you earn: the same flat style as ILLUSTRATIONS, one for each rank from Stroller up plus one
 * for each of many badges. Kept apart from ILLUSTRATIONS so the default picture picked from a user id never changes.
 */
export type LockedIllustration = LibraryAvatar & { unlock: Unlock };
const art = (
  name: string,
  label: string,
  source: number,
  unlock: Unlock,
): LockedIllustration => ({ id: `lib:${name}`, label, source, unlock });
export const LOCKED_ILLUSTRATIONS: LockedIllustration[] = [
  art(
    "gondola",
    "Venice gondola",
    require("@/assets/avatars/gondola.png"),
    rank(2, "Stroller"),
  ),
  art(
    "campervan",
    "Camper van",
    require("@/assets/avatars/campervan.png"),
    rank(3, "Rover"),
  ),
  art(
    "treasure",
    "Treasure map",
    require("@/assets/avatars/treasure.png"),
    rank(4, "Pathfinder"),
  ),
  art(
    "pyramids",
    "Pyramids",
    require("@/assets/avatars/pyramids.png"),
    rank(5, "Trailblazer"),
  ),
  art(
    "cruiseship",
    "Cruise ship",
    require("@/assets/avatars/cruiseship.png"),
    rank(6, "Navigator"),
  ),
  art(
    "privatejet",
    "Private jet",
    require("@/assets/avatars/privatejet.png"),
    rank(7, "Jet-setter"),
  ),
  art(
    "caravan",
    "Desert caravan",
    require("@/assets/avatars/caravan.png"),
    rank(8, "Nomad"),
  ),
  art(
    "rocket",
    "Rocket",
    require("@/assets/avatars/rocket.png"),
    rank(9, "Odyssey"),
  ),
  art(
    "trophy",
    "Golden trophy",
    require("@/assets/avatars/trophy.png"),
    rank(10, "Legend"),
  ),
  art(
    "giraffe",
    "Giraffe",
    require("@/assets/avatars/giraffe.png"),
    badge("wildlife", 2, "Wildlife in the wild, level 2"),
  ),
  art(
    "castle",
    "Fairytale castle",
    require("@/assets/avatars/castle.png"),
    badge("castles", 1, "Visit a castle or palace"),
  ),
  art(
    "igloo",
    "Igloo",
    require("@/assets/avatars/igloo.png"),
    badge("snow-days", 1, "Have a snow day"),
  ),
  art(
    "waterfall",
    "Waterfall",
    require("@/assets/avatars/waterfall.png"),
    badge("waterfalls", 1, "See a waterfall"),
  ),
  art(
    "onsen",
    "Hot spring",
    require("@/assets/avatars/onsen.png"),
    badge("hot-springs", 1, "Soak in a hot spring, onsen or spa"),
  ),
  art(
    "ruins",
    "Ancient ruins",
    require("@/assets/avatars/ruins.png"),
    badge("ruins", 1, "Explore an ancient site"),
  ),
  art(
    "pagoda",
    "Pagoda",
    require("@/assets/avatars/pagoda.png"),
    badge("sacred", 1, "Visit a temple, church or mosque"),
  ),
  art(
    "iceberg",
    "Glacier",
    require("@/assets/avatars/iceberg.png"),
    badge("glaciers", 1, "See a glacier"),
  ),
  art(
    "canyon",
    "Canyon",
    require("@/assets/avatars/canyon.png"),
    badge("canyons", 1, "See a canyon or gorge"),
  ),
  art(
    "cave",
    "Cave",
    require("@/assets/avatars/cave.png"),
    badge("caves", 1, "Go into a cave"),
  ),
  art(
    "steamtrain",
    "Steam train",
    require("@/assets/avatars/steamtrain.png"),
    badge("steam", 1, "Ride a steam or heritage train"),
  ),
  art(
    "nighttrain",
    "Night train",
    require("@/assets/avatars/nighttrain.png"),
    badge("sleeper-trains", 1, "Take an overnight train"),
  ),
  art(
    "reef",
    "Coral reef",
    require("@/assets/avatars/reef.png"),
    badge("diving", 2, "Diving and snorkelling, level 2"),
  ),
  art(
    "bridge",
    "Famous bridge",
    require("@/assets/avatars/bridge.png"),
    badge("bridges", 1, "Cross a famous bridge"),
  ),
  art(
    "streetart",
    "Street art",
    require("@/assets/avatars/streetart.png"),
    badge("street-art", 1, "Seek out a street art spot"),
  ),
  art(
    "noodles",
    "Noodle bowl",
    require("@/assets/avatars/noodles.png"),
    badge("cooking", 1, "Take a cooking class"),
  ),
  art(
    "market",
    "Market stall",
    require("@/assets/avatars/market.png"),
    badge("markets", 1, "Wander a market"),
  ),
  art(
    "coaster",
    "Roller coaster",
    require("@/assets/avatars/coaster.png"),
    badge("theme-parks", 1, "Go to a theme park"),
  ),
  art(
    "canoe",
    "Lake canoe",
    require("@/assets/avatars/canoe.png"),
    badge("lakes", 1, "Spend time at a lake"),
  ),
  art(
    "toucan",
    "Toucan",
    require("@/assets/avatars/toucan.png"),
    badge("jungle", 1, "Explore a jungle or rainforest"),
  ),
  art(
    "fireworks",
    "Fireworks",
    require("@/assets/avatars/fireworks.png"),
    badge("celebrations", 1, "Take a trip for a big occasion"),
  ),
  art(
    "seaplane",
    "Seaplane",
    require("@/assets/avatars/seaplane.png"),
    badge("scenic-flights", 1, "Take a scenic flight"),
  ),
  art(
    "treehouse",
    "Treehouse",
    require("@/assets/avatars/treehouse.png"),
    badge("unusual-stays", 1, "Sleep somewhere unusual"),
  ),
];

/** True for a traveller skin. */
export const isSkin = (avatarUrl: string | undefined | null) =>
  !!avatarUrl?.startsWith("lib:skin-");

const byId = new Map<string, LibraryAvatar>(
  [...ILLUSTRATIONS, ...LOCKED_ILLUSTRATIONS, ...SKINS].map((a) => [a.id, a]),
);

/** The library picture for a stored `lib:` id, including every look and tone of a skin. */
function libraryPicture(avatarUrl: string): LibraryAvatar | undefined {
  const hit = byId.get(avatarUrl);
  if (hit) return hit;
  const p = parseSkin(avatarUrl);
  return p
    ? {
        id: avatarUrl,
        label: p.skin.label,
        source: skinVariantSource(p.skin, p.look, p.tone),
      }
    : undefined;
}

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
    return (libraryPicture(avatarUrl) ?? defaultAvatar(userId)).source!;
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
